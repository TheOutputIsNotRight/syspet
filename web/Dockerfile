# This nginx image already runs as a normal user (number 101).
FROM nginxinc/nginx-unprivileged:stable-alpine

USER root
RUN mkdir /data && chown 1000:1000 /data
USER 101

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY *.html *.css *.js /site/
COPY art /site/art
