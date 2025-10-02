# Stage 1: Build
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .

# Accept build arguments for environment variables
ARG VITE_BACKEND_URL
ARG VITE_NODE_ENV

# Set environment variables for build
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL
ENV VITE_NODE_ENV=$VITE_NODE_ENV

RUN npm run build

# Stage 2: Serve
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html

COPY ./nginx.conf /etc/nginx/conf.d/default.conf
COPY ./certs/selfsigned.crt /etc/ssl/certs/selfsigned.crt
COPY ./certs/selfsigned.key /etc/ssl/certs/selfsigned.key

EXPOSE 443
CMD ["nginx", "-g", "daemon off;"]
