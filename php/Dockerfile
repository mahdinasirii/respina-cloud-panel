FROM php:8.4-apache
RUN php -r 'exit(extension_loaded("curl") ? 0 : 1);' \
    && printf 'ServerSignature Off\nServerTokens Prod\n' > /etc/apache2/conf-available/respina.conf \
    && a2enconf respina
COPY index.php /var/www/html/legacy/index.php

HEALTHCHECK --interval=5s --timeout=3s --start-period=5s --retries=15 \
    CMD ["php", "-r", "$request = curl_init('http://127.0.0.1/legacy/?customer_id=bad'); curl_setopt_array($request, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 2]); curl_exec($request); exit(curl_getinfo($request, CURLINFO_RESPONSE_CODE) === 400 ? 0 : 1);"]
