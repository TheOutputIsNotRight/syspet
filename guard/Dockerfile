FROM debian:13-slim

# procps gives us ps, iproute2 gives us ss
RUN apt-get update && apt-get install -y --no-install-recommends procps iproute2 \
    && rm -rf /var/lib/apt/lists/*

RUN mkdir /data && chown 1000:1000 /data

COPY guard.sh known-processes.txt /app/
USER 1000
CMD ["bash", "/app/guard.sh"]
