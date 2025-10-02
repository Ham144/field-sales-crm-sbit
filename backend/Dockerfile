FROM node:18-alpine

WORKDIR /app

# Install dependencies untuk build native module
RUN apk add --no-cache python3 g++ make cairo-dev giflib-dev pango-dev jpeg-dev

COPY package*.json ./
RUN npm install --production
COPY . .

EXPOSE 1990
CMD ["npm", "start"]
