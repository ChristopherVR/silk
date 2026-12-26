/** A page in the background has its clocks slowed to a crawl. A worker's are left alone. */
setInterval(() => postMessage(0), 50);
