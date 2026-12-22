# syntax=docker/dockerfile:1
# Static site: no build step, served by nginx.
FROM nginx:1.27-alpine AS runner
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html /usr/share/nginx/html/
COPY css /usr/share/nginx/html/css
COPY js /usr/share/nginx/html/js
COPY heroes /usr/share/nginx/html/heroes
EXPOSE 80
