FROM node:14.16
RUN apt-get update \
    && apt-get install apache2 -y \
    && apt-get install libapache2-mod-security2 -y
COPY /app/proximity/waf/modsecurity.conf /etc/modsecurity/modsecurity.conf 
COPY app/proximity /app/proximity
WORKDIR /app
ENV PORT 5005
RUN npm install /app/proximity
ENTRYPOINT ["node", "/app/proximity/index.js"]
