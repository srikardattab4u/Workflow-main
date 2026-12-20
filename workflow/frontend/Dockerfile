FROM node:22-alpine AS builder
WORKDIR /app
ARG VITE_NEON_AUTH_URL
ARG VITE_DEMO_MODE=false
ARG VITE_DEMO_ADMIN_EMAIL=admin@workflow.local
ARG VITE_DEMO_ADMIN_PASSWORD=WorkflowDemo123!
ENV VITE_NEON_AUTH_URL=$VITE_NEON_AUTH_URL
ENV VITE_DEMO_MODE=$VITE_DEMO_MODE
ENV VITE_DEMO_ADMIN_EMAIL=$VITE_DEMO_ADMIN_EMAIL
ENV VITE_DEMO_ADMIN_PASSWORD=$VITE_DEMO_ADMIN_PASSWORD
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:1.27-alpine AS runner
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
