const BUG = process.env.BUG ?? "0";

const { LOGS_TOKEN, INGESTING_HOST } = process.env;

async function log(
  level: "info" | "error" | "warn",
  message: string,
  data?: {},
) {
  console.log(`[${level}] ${message}`, JSON.stringify(data, null, 2) ?? "");

  if (!INGESTING_HOST || !LOGS_TOKEN) return;

  fetch(`https://${INGESTING_HOST}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOGS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      dt: new Date().toISOString(),
      level,
      message,
      ...data,
    }),
  })
    .then((r) => {
      if (!r.ok) console.error("log rejected:", r.status);
    })
    .catch((e) => console.error("log failed:", e.message));
}

let active = 0;

// simulate a database connection
async function query() {
  if (active >= 20) {
    throw new Error("Connection pool exhausted");
  }
  active++;
  try {
    await Bun.sleep(30 + active * 20);
  } finally {
    active--;
  }
}
async function queryWithRetry(orderId: string) {
  const timeoutMs = BUG === "2" ? 40 : 1000;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const timeout = Bun.sleep(timeoutMs).then(() => {
        throw new Error("query timed out");
      });
      await Promise.race([query(), timeout]); // a timed-out query keeps running
      return;
    } catch (e) {
      log("warn", (e as Error).message, {
        orderId,
        attempt,
        activeConnections: active,
      });
    }
  }
  throw new Error("database unavailable");
}
const prices: Record<string, number> = {
  pen: 20,
  book: 250,
  bag: 900,
};

if (BUG !== "1") prices.mug = 150;

const server = Bun.serve({
  port: 3000,
  routes: {
    "/order": {
      POST: async (req) => {
        const orderId = crypto.randomUUID().slice(0, 8);
        try {
          const body = await req.json();
          const { item, qty } = body as { item: string; qty: number };
          await queryWithRetry(orderId);
          const unitPrice = prices[item]!;
          if (unitPrice === undefined)
            throw new Error(`no price for item: ${item}`);
          const bill = BUG === "3" && qty > 3 ? qty - 1 : qty;

          const total = bill * unitPrice;

          log("info", "Order processed", {
            orderId,
            item,
            qty,
            total,
            unitPrice,
          });
          return new Response(JSON.stringify({ total, unitPrice }), {
            status: 200,
          });
        } catch (error) {
          log("error", "Error processing order", {
            orderId,
            error: (error as Error).message,
          });
          return new Response(
            JSON.stringify({ error: "Internal server error" }),
            {
              status: 500,
            },
          );
        }
      },
    },
  },
});

log("info", "Server is running", { url: server.url });
