# Decision log

For each component: the options, what we chose, and why, in our own words.

## History format
- **Options:** CSV, JSON Lines, pipe-separated, InfluxDB
- **We chose:**
- **Why:**

## How the parts share data
- **Options:** files in a shared Docker volume, a small HTTP API, a database
- **We chose:**
- **Why:**

## Prediction method
- **Options:** moving average, trend, both
- **We chose:**
- **Why it fits our data:** (use the numbers from `brain/backtest.sh`)

## Extra metric
- **Options:** zombies, open files, logged-in users, USB devices
- **We chose:**
- **Why:**

## Web server
- **Options:** nginx, Python `http.server`, Node
- **We chose:**
- **Why:**
