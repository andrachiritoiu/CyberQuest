FROM python:3.12-alpine

WORKDIR /app
COPY banner_server.py .

EXPOSE 21/tcp 2323/tcp 1900/udp 8080/tcp
CMD ["python3", "-u", "banner_server.py"]
