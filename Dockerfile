FROM ubuntu
RUN apt-get update
RUN apt-get install nodejs -y
RUN apt-get install npm -y
EXPOSE 5003
ENV PORT=5003
ENV NODE_TLS_REJECT_UNAUTHORIZED=0
ENV PROXIMITY_URL=http://kushal.parikh.sb.intern.monoxor.com:5003/ewallet/wallet
ENV TARGET_URL=https://kushal.parikh.sb.intern.monoxor.com:8080/data-services/crud/rsga/ewallet/wallet
ENV DATA_SERVICES_URL=https://kushal.parikh.sb.intern.monoxor.com:8080/data-services/crud/k8ti/proximity/
ENV VIRTUAL_SERVICE_ID=3091c409-ae9d-4580-8aa9-4e23cf222fff
ENV POLICIES_DIR=policies
ENV TOKEN_SECRET=automatestuff
COPY app /app
WORKDIR /app
RUN npm install
ENTRYPOINT ["node", "index.js"]