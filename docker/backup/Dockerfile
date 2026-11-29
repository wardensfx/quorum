# SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
# SPDX-License-Identifier: AGPL-3.0-or-later

# Sauvegarde : pg_dump vers un dépôt restic chiffré (ADR-0001).
FROM restic/restic:0.20.0 AS restic

FROM postgres:17-alpine
COPY --from=restic /usr/bin/restic /usr/local/bin/restic
COPY backup.sh healthcheck.sh /usr/local/bin/
RUN chmod 0755 /usr/local/bin/backup.sh /usr/local/bin/healthcheck.sh \
 && mkdir -p /backups && chown postgres:postgres /backups
ENV RESTIC_REPOSITORY=/backups/restic RESTIC_PASSWORD_FILE=/run/secrets/restic_password
USER postgres
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 CMD ["healthcheck.sh"]
ENTRYPOINT ["backup.sh"]
