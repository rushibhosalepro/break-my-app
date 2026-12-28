function log(level: "info" | "error", message: string, data?: {}) {
  console.log(`[${level}] ${message}`, JSON.stringify(data, null, 2) ?? "");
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
        try {
          const body = await req.json();
          const { item, qty } = body as { item: string; qty: number };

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
