FROM node:22-alpine AS build

WORKDIR /workspace

COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY services/api-gateway/package.json services/api-gateway/package.json
COPY services/content-service/package.json services/content-service/package.json
COPY services/quiz-service/package.json services/quiz-service/package.json
COPY services/importer/package.json services/importer/package.json
COPY prisma/schema.prisma prisma/schema.prisma

RUN npm ci
RUN npm run db:generate

COPY apps apps
COPY packages packages
COPY services services
COPY prisma prisma

ARG VITE_API_BASE_URL=
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

FROM node:22-alpine AS api-gateway

ENV NODE_ENV=production
ENV PORT=3000
WORKDIR /workspace

COPY --from=build /workspace/package.json /workspace/package-lock.json ./
COPY --from=build /workspace/node_modules ./node_modules
COPY --from=build /workspace/packages/shared/package.json ./packages/shared/package.json
COPY --from=build /workspace/packages/shared/dist ./packages/shared/dist
COPY --from=build /workspace/services/api-gateway/package.json ./services/api-gateway/package.json
COPY --from=build /workspace/services/api-gateway/dist ./services/api-gateway/dist
COPY --from=build /workspace/prisma ./prisma

EXPOSE 3000
CMD ["npm", "run", "start", "-w", "@anime-master/api-gateway"]

FROM nginx:1.27-alpine AS web

COPY infra/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/apps/web/dist /usr/share/nginx/html

EXPOSE 80
