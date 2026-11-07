FROM alpine:3.20

# Safe SSH test target:
# - host keys are generated inside the image, never committed
# - the only account is locked with a nologin shell
# - password and public-key authentication are disabled
RUN apk add --no-cache openssh-server \
    && ssh-keygen -A \
    && mkdir -p /run/sshd \
    && adduser -D -H -s /sbin/nologin lab
# adduser -D creates the account with a locked password; no passwd call is needed.

COPY sshd_config /etc/ssh/sshd_config
RUN chmod 600 /etc/ssh/sshd_config

EXPOSE 22
CMD ["/usr/sbin/sshd", "-D", "-e"]
