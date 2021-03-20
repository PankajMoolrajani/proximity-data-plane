FROM ubuntu
RUN apt-get update
RUN apt-get install nodejs -y
RUN apt-get install npm -y
EXPOSE 5005
ENV PORT=5005
EXPOSE 8181
COPY app /app
WORKDIR /app
RUN npm install
# ENTRYPOINT ["node", "index.js"]