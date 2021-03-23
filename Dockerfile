FROM node
EXPOSE 5000
ENV PORT=5000
ENV DATA_SERVICES_URL=https://dev.monoxor.com/data-services/crud/k8ti/proximity
ENV TOKEN_SECRET=automatestuff
COPY app /app
WORKDIR /app
RUN npm install
ENTRYPOINT ["node", "index.js"]