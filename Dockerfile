FROM node:22-alpine

WORKDIR /app

# Install dependencies first for better caching
COPY package*.json ./
RUN npm install

# Copy source files
COPY . .

# Expose the port
EXPOSE 3000

# Run the development server (for production, use build and serve)
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
