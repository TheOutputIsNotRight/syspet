FROM debian:13-slim

# tzdata lets strftime know our time zone when it names the day
RUN apt-get update && apt-get install -y --no-install-recommends tzdata \
    && rm -rf /var/lib/apt/lists/*

RUN mkdir /data && chown 1000:1000 /data

COPY *.sh *.awk /app/
USER 1000
CMD ["bash", "/app/brain.sh"]
