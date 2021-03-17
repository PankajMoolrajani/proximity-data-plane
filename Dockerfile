FROM ubuntu
RUN apt-get update
RUN apt-get install nodejs -y
RUN apt-get install npm -y
EXPOSE 5010
ENV PORT=5010
ENV NODE_TLS_REJECT_UNAUTHORIZED=0
ENV PROXIMITY_URL=http://kushal.parikh.sb.intern.monoxor.com:5005/ewallet/wallet
ENV TARGET_URL=https://kushal.parikh.sb.intern.monoxor.com:8080/data-services/crud/rsga/ewallet/wallet
ENV DATA_SERVICES_URL=https://kushal.parikh.sb.intern.monoxor.com:8080/data-services/crud/k8ti/proximity/
ENV VIRTUAL_SERVICE_ID=5f73ef811dd57a9a940bf59e
ENV POLICIES_DIR=policies
ENV TOKEN_SECRET=automatestuff
ENV WAF_ENABLE=true
ENV AUTH_TYPE=API_KEY
ENV API_KEY=68fdb076a9e6707f61e3fa43329203308d51a8c913689997af1cs
ENV BASIC_AUTH_USER=
ENV BASIC_AUTH_PASS=
COPY app /app
WORKDIR /app
RUN npm install
ENTRYPOINT ["node", "index.js"]