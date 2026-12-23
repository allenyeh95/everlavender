import time
import requests
import traceback
from decimal import Decimal, ROUND_DOWN
from eth_account import Account
from hyperliquid.info import Info
from hyperliquid.exchange import Exchange
from hyperliquid.utils import constants

# ================= Configuration =================
# Keep API Wallet private key here
MY_PRIVATE_KEY = ""     # Enter your API wallet private key here

# Key: manually specify your vault address (the one holding funds)
MY_VAULT_ADDRESS = ""   # Enter your vault address here

TARGET_ADDRESS = ""     # Enter target address to copy trade here

# ---- Coin Selection ----
# Only copy these coins; leave empty set() to copy all
ALLOWED_COINS = {"HYPE"}
# Blacklist: skip even if the target holds them (takes priority over ALLOWED_COINS)
BLOCKED_COINS = set()
# Whether to close previously copied positions when a coin is removed from scope
CLOSE_EXCLUDED_ON_REMOVE = False
# ------------------------

# Position sizing ratio
MY_RATIO = 0.01
# Leverage
MY_LEVERAGE = 10

# Telegram settings
TG_TOKEN = ""           # Enter your Telegram bot token here
TG_CHAT_ID = ""         # Enter your Telegram chat ID here
TG_PROXY = None

# Polling interval and cooldown (seconds)
UPDATE_INTERVAL = 5
COOLDOWN_TIME = 8
# =================================================

BASE_URL = constants.MAINNET_API_URL
ACCOUNT_SUFFIX = MY_VAULT_ADDRESS[-5:] if MY_VAULT_ADDRESS else "VAULT"

if not MY_PRIVATE_KEY or not MY_VAULT_ADDRESS or not TARGET_ADDRESS:
    raise ValueError(
        "Please set MY_PRIVATE_KEY, MY_VAULT_ADDRESS, and TARGET_ADDRESS "
        "in the configuration section before running."
    )

wallet = Account.from_key(MY_PRIVATE_KEY)
info = Info(BASE_URL, skip_ws=True)

# Key: passing vault_address routes all actions to your vault
# Signs with the API wallet private key while operating MY_VAULT_ADDRESS funds
exchange = Exchange(wallet, BASE_URL, vault_address=MY_VAULT_ADDRESS)

last_trade_time = 0.0

def is_coin_allowed(coin):
    if coin in BLOCKED_COINS:
        return False
    if ALLOWED_COINS and coin not in ALLOWED_COINS:
        return False
    return True

def get_account_status():
    try:
        # Query vault status
        state = info.user_state(MY_VAULT_ADDRESS)
        equity = float(state.get("marginSummary", {}).get("accountValue", 0))
        withdrawable = float(state.get("withdrawable", 0))
        return equity, withdrawable
    except Exception:
        return 0.0, 0.0

def send_telegram(message):
    if not TG_TOKEN or not TG_CHAT_ID:
        return
    try:
        url = f"https://api.telegram.org/bot{TG_TOKEN}/sendMessage"
        payload = {"chat_id": TG_CHAT_ID, "text": f"[{ACCOUNT_SUFFIX}]\n{message}"}
        proxies = {"http": TG_PROXY, "https": TG_PROXY} if TG_PROXY else None
        # Set timeout=(3, 5) to prevent Telegram delays from blocking the main loop
        requests.post(url, json=payload, timeout=(3, 5), proxies=proxies)
    except KeyboardInterrupt:
        raise
    except Exception as e:
        print(f"Failed to send Telegram message: {e}")

def get_target_positions():
    try:
        state = info.user_state(TARGET_ADDRESS)
        positions = {}
        for pos in state.get("assetPositions", []):
            p = pos["position"]
            coin = p["coin"]
            size = float(p["szi"])
            if size == 0:
                continue
            if not is_coin_allowed(coin):
                continue
            positions[coin] = {
                "size": abs(size),
                "direction": "LONG" if size > 0 else "SHORT"
            }
        return positions
    except Exception as e:
        print(f"Failed to fetch target positions: {e}")
        return {}

def get_my_positions():
    try:
        # Query vault positions
        state = info.user_state(MY_VAULT_ADDRESS)
        positions = {}
        for pos in state.get("assetPositions", []):
            p = pos["position"]
            size = float(p["szi"])
            if size != 0:
                positions[p["coin"]] = {
                    "size": abs(size),
                    "direction": "LONG" if size > 0 else "SHORT"
                }
        return positions
    except Exception as e:
        print(f"Failed to fetch my positions: {e}")
        return {}

def get_sz_decimals(coin):
    try:
        meta = info.meta()
        for asset in meta["universe"]:
            if asset["name"] == coin:
                return asset["szDecimals"]
    except Exception:
        pass
    return 2

def round_size(size, decimals):
    factor = Decimal(10) ** -decimals
    return float(Decimal(str(size)).quantize(factor, rounding=ROUND_DOWN))

def format_price(price):
    if price == 0:
        return 0.0
    d_price = Decimal(str(price))
    exponent = d_price.adjusted()
    decimals = max(0, 4 - exponent)
    decimals = min(decimals, 6)
    factor = Decimal(10) ** -decimals
    return float(d_price.quantize(factor, rounding=ROUND_DOWN))

def execute_trade(coin, target_size, my_size, direction, target_price):
    global last_trade_time

    if time.time() - last_trade_time < COOLDOWN_TIME:
        return

    fresh_positions = get_my_positions()
    fresh = fresh_positions.get(coin, {"size": 0.0, "direction": None})
    my_size = 0.0 if fresh["direction"] != direction else fresh["size"]

    my_size = my_size or 0.0
    my_target_size = target_size * MY_RATIO
    decimals = get_sz_decimals(coin)
    my_target_size = round_size(my_target_size, decimals)

    diff = my_target_size - my_size
    if abs(diff) < (10 ** -decimals):
        return

    if diff > 0:
        side = "buy" if direction == "LONG" else "sell"
        action_str = f"{direction} Increase"
    else:
        side = "sell" if direction == "LONG" else "buy"
        action_str = f"{direction} Decrease"

    size_to_trade = abs(diff)
    reduce_only = (my_size > 0 and diff < 0)

    equity, withdrawable = get_account_status()
    estimated_notional = size_to_trade * target_price
    estimated_margin = estimated_notional / MY_LEVERAGE

    if not reduce_only and estimated_margin > (withdrawable * 0.95):
        err_msg = (
            f"❌ Insufficient vault margin, skipping order\n"
            f"Coin: {coin}\n"
            f"Required Margin: ${estimated_margin:.2f}\n"
            f"Available Balance: ${withdrawable:.2f}"
        )
        print(err_msg)
        send_telegram(err_msg)
        last_trade_time = time.time()
        return

    print(f"\n[Placing Order] {coin} {side} {size_to_trade} (Target: {my_target_size}, Current: {my_size})")

    try:
        exchange.update_leverage(MY_LEVERAGE, coin, is_cross=True)

        slippage = 0.01
        raw_px = target_price * (1 + slippage) if side == "buy" else target_price * (1 - slippage)
        px = format_price(raw_px)

        order_result = exchange.order(
            coin,
            side == "buy",
            size_to_trade,
            px,
            {"limit": {"tif": "Ioc"}},
            reduce_only=reduce_only
        )

        if order_result["status"] == "ok":
            last_trade_time = time.time()

            try:
                statuses = order_result["response"]["data"]["statuses"]
                if "filled" in statuses[0]:
                    filled_info = statuses[0]["filled"]
                    oid_text = (
                        f"OID: {filled_info.get('oid', 'N/A')}\n"
                        f"Avg Price: {filled_info.get('avgPx', 'N/A')}\n"
                        f"Filled Size: {filled_info.get('totalSz', 'N/A')}"
                    )
                    print(f"✅ Order Info (OID):\n{oid_text}")
                else:
                    oid_text = f"Status: {statuses}"
                    print(f"⚠️ Not fully filled: {oid_text}")
                    if "error" in str(oid_text):
                        last_trade_time = time.time() + 30
            except Exception:
                oid_text = f"Failed to parse OID: {order_result}"
                print(oid_text)

            equity, _ = get_account_status()
            msg = (
                f"✅ Copy Trade Success: {coin} {action_str}\n"
                f"Expected Size: {size_to_trade}\n"
                f"Est. Price: {target_price:.4f}\n"
                f"--- OID Info ---\n{oid_text}\n----------------\n"
                f"Current Vault Equity: ${equity:,.2f}"
            )
            send_telegram(msg)
        else:
            print(f"Order failed: {order_result}")
            send_telegram(f"⚠️ Order failed: {coin} {action_str}\nReason: {order_result}")

    except Exception as e:
        print(f"Order exception: {e}")
        send_telegram(f"⚠️ Order exception: {coin}\n{e}")

def main_loop():
    allowed_desc = "ALL" if not ALLOWED_COINS else ", ".join(sorted(ALLOWED_COINS))
    blocked_desc = "NONE" if not BLOCKED_COINS else ", ".join(sorted(BLOCKED_COINS))

    print("🚀 Starting auto copy trader (Vault Mode)")
    print(f"   Derived Key (API): {wallet.address}")
    print(f"   Active Vault: {MY_VAULT_ADDRESS}")
    print(f"   Allowed Coins: {allowed_desc}")
    print(f"   Blocked Coins: {blocked_desc}")

    send_telegram(
        f"🚀 Auto copy trader started (Vault Mode)\n"
        f"Active Vault: {MY_VAULT_ADDRESS}\n"
        f"Allowed Coins: {allowed_desc}\n"
        f"Blocked Coins: {blocked_desc}"
    )

    while True:
        try:
            target_positions = get_target_positions()
            my_positions = get_my_positions()
            mids = info.all_mids()

            # 1) Follow target positions
            for coin, t_pos in target_positions.items():
                price = float(mids.get(coin, 0))
                if price == 0:
                    continue

                my_pos = my_positions.get(coin, {"size": 0.0, "direction": None})
                my_size = 0.0 if my_pos["direction"] != t_pos["direction"] else my_pos["size"]

                execute_trade(coin, t_pos["size"], my_size, t_pos["direction"], price)

            # 2) Close positions no longer held by the target
            for coin, my_pos in my_positions.items():
                if coin in target_positions:
                    continue

                if not is_coin_allowed(coin) and not CLOSE_EXCLUDED_ON_REMOVE:
                    continue

                price = float(mids.get(coin, 0))
                if price == 0:
                    continue
                print(f"Target closed {coin}, preparing to close position")
                execute_trade(coin, 0.0, my_pos["size"], my_pos["direction"], price)

        except Exception as e:
            print(f"Main loop error: {e}")
            traceback.print_exc()

        time.sleep(UPDATE_INTERVAL)

if __name__ == "__main__":
    main_loop()

