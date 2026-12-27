FROM postgres:16-alpine
RUN apk add --no-cache openssl
COPY docker-entrypoint-ssl.sh /usr/local/bin/docker-entrypoint-ssl.sh
RUN chmod 755 /usr/local/bin/docker-entrypoint-ssl.sh
ENTRYPOINT ["docker-entrypoint-ssl.sh"]
CMD ["postgres"]
