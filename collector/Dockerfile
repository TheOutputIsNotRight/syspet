FROM debian:13-slim

# procps gives us ps and free
RUN apt-get update && apt-get install -y --no-install-recommends procps \
    && rm -rf /var/lib/apt/lists/*

# /data must belong to the normal user we run as
RUN mkdir /data && chown 1000:1000 /data

COPY *.sh /app/
USER 1000
CMD ["bash", "/app/collector.sh"]
