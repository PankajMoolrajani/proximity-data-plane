FROM node
EXPOSE 5000
ENV PORT=5000
ENV TOKEN_SECRET=automatestuff
COPY app /app
WORKDIR /app
RUN npm install
# ENTRYPOINT ["node", "index.js"]