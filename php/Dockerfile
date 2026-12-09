FROM php:8.4-cli-alpine
RUN if ! php -r "exit(extension_loaded('curl') ? 0 : 1);"; then apk add --no-cache libcurl \
    && apk add --no-cache --virtual .build-deps curl-dev $PHPIZE_DEPS \
    && docker-php-ext-install curl \
    && apk del .build-deps; fi
WORKDIR /app
COPY index.php .
USER nobody
CMD ["php", "-S", "0.0.0.0:8080", "index.php"]
