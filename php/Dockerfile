FROM php:8.4-apache
RUN php -r 'exit(extension_loaded("curl") ? 0 : 1);' \
    && printf 'ServerSignature Off\nServerTokens Prod\n' > /etc/apache2/conf-available/respina.conf \
    && a2enconf respina
COPY index.php /var/www/html/legacy/index.php
