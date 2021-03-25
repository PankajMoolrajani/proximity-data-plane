FROM ubuntu
ENV TZ="Africa/Lusaka"
RUN ln -s /usr/share/zoneinfo/Asia/Tehran /etc/localtime
# ARG DEBIAN_FRONTEND=noninteractive
RUN apt-get update \
    && apt-get install apache2 -y \
    && apt-get install libapache2-mod-security2 -y
COPY /app/waf/modsecurity.conf /etc/modsecurity/modsecurity.conf

RUN apt-get install nodejs -y
RUN apt-get install npm -y
EXPOSE 5005
ENV PORT=5005
EXPOSE 8181
EXPOSE 80
COPY app /app
WORKDIR /app
RUN npm install
ENTRYPOINT ["node", "index.js"]
# ENTRYPOINT ["/bin/sleep", "216000"]



