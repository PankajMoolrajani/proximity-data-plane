FROM ubuntu
RUN apt-get update
RUN apt-get install nodejs -y
RUN apt-get install npm -y
EXPOSE 5000
ENV PORT=5000
ENV DATA_SERVICES_URL=https://kushal.parikh.sb.intern.monoxor.com:8080/data-services/crud/k8ti/proximity/
ENV POLICIES_DIR=policies
ENV TOKEN_SECRET=automatestuff
COPY app /app
WORKDIR /app
RUN npm install
# ENTRYPOINT ["node", "index.js"]