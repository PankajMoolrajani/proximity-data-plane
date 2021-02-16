FROM ubuntu
RUN apt-get update
RUN apt-get install nodejs -y
RUN apt-get install npm -y
EXPOSE 5005
ENV PORT=5005
ENV NODE_TLS_REJECT_UNAUTHORIZED=0
ENV PROXIMITY_URL=http://kushal.parikh.sb.intern.monoxor.com:5005/ewallet/wallet
ENV TARGET_URL=https://kushal.parikh.sb.intern.monoxor.com:8080/data-services/crud/rsga/ewallet/wallet
ENV DATA_SERVICES_URL=https://kushal.parikh.sb.intern.monoxor.com:8080/data-services/crud/k8ti/proximity/
ENV VIRTUAL_SERVICE_ID=5f73ef811dd57a9a940bf59e
ENV POLICIES_DIR=policies
ENV TOKEN_SECRET=automatestuff
COPY app /app
WORKDIR /app
RUN npm install
ENTRYPOINT ["node", "index.js"]