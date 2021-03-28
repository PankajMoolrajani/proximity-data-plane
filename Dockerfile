FROM node
RUN apt-get update \
    && apt-get install apache2 -y \
    && apt-get install libapache2-mod-security2 -y
COPY /app/proximity/waf/modsecurity.conf /etc/modsecurity/modsecurity.conf
EXPOSE 5000
ENV PORT=5000
ENV TOKEN_SECRET=automatestuff
COPY app/proximity /app/proximity
WORKDIR /app
RUN npm install /app/proximity
ENTRYPOINT ["node", "/app/proximity/index.js"]