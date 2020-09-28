FROM ubuntu
RUN apt-get update
RUN apt-get install nodejs -y
RUN apt-get install npm -y
EXPOSE 8181
EXPOSE 5005
ENV PORT=5005
COPY app /app
WORKDIR /app/dp 
CMD ["chmod", "a+x", "/app/*"]
# ENTRYPOINT ["/usr/bin/node"]
# CMD ["/app/dp/start.script.js"]
