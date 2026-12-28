const items = ["pen", "book", "bag", "mug"];
let ok = 0,
  failed = 0;

async function worker() {
  for (let i = 0; i < 25; i++) {
    const res = await fetch("http://localhost:3000/order", {
      method: "POST",
      body: JSON.stringify({
        item: items[Math.floor(Math.random() * items.length)],
        qty: 1 + Math.floor(Math.random() * 6),
      }),
    });
    res.ok ? ok++ : failed++;
  }
}

await Promise.all([worker(), worker(), worker(), worker()]);
console.log({ ok, failed });
