function log(level: "info" | "error" | "warn", message: string, data?: {}) {
  console.log(`[${level}] ${message}`, JSON.stringify(data, null, 2) ?? "");
}

let active = 0;

// simulate a database connection
async function query() {
  if (active > 20) {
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
  const timeoutMs = 1000;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const timeout = Bun.sleep(timeoutMs).then(() => {
        throw new Error("query timed out");
      });
      Promise.race([query(), timeout]);
      return;
    } catch (error) {
      log("warn", (error as Error).message, {
        orderId,
        attempt,
        activeConnections: active,
      });
    }
  }
}
const prices: Record<string, number> = {
  pen: 10,
  notebook: 120,
  backpack: 950,
};

const server = Bun.serve({
  port: 3000,
  routes: {
    "/orders": {
      POST: async (req) => {
        const orderId = crypto.randomUUID().slice(0, 8);
        try {
          const body = await req.json();
          const { item, qty } = body as { item: string; qty: number };
          await queryWithRetry(orderId);
          const unitPrice = prices[item]!;
          const total = unitPrice * qty;

          log("info", "Order processed", { item, qty, total, unitPrice });
          return new Response(JSON.stringify({ total, unitPrice }), {
            status: 200,
          });
        } catch (error) {
          log("error", "Error processing order", { error });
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
