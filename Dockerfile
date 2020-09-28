FROM ubuntu
RUN apt-get update
RUN apt-get install nodejs -y
RUN apt-get install npm -y
# EXPOSE 8181
EXPOSE 5005
ENV PORT=5005
ENV PROXIMITY_GRAPHQL_URL=https://graphql-prod.monoxor.com/graphql/proximity/protected
COPY app /app
WORKDIR /app
CMD ["chmod", "a+x", "/app/*"]
ENTRYPOINT ["/usr/bin/node"]
CMD ["/app/start.script.js"]
