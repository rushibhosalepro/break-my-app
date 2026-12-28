# Break My App

Can an AI find the real cause of a bug from logs alone?

I planted bugs in a small Bun server, sent its logs to Better Stack,
and asked ChatGPT to find the cause.

## Results

| Bug | Result | Notes                                            |
| --- | ------ | ------------------------------------------------ |
| 1   | Solved | Found the missing price                          |
| 2   | Partly | Blamed pool exhaustion, missed the short timeout |
| 3   | Partly | Found wrong totals, missed the pattern           |

## Run it

1. Create a JavaScript source in Better Stack.
2. Copy `.env.example` to `.env` and add your host and token.
3. Start the server with `BUG` set to 0 (healthy), 1, 2 or 3:

   ```powershell
   $env:BUG="1"; bun .\src\server.ts
   ```

   On macOS or Linux: `BUG=1 bun src/server.ts`

4. In a second terminal, run `bun src/traffic.ts`.

## Ask the AI

In a new chat that has not seen the code:

> Read the break-my-app logs between [start] and [end].
> Customers report problems with orders. What is the root cause?

## Limits

The database is simulated and each bug was run once.
