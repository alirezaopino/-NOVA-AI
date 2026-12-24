# NOVA AI

A mobile-friendly Persian/English AI assistant powered by the OpenAI API.

## Deployment

This project uses Vercel Functions for the backend. GitHub Pages alone cannot securely run the API proxy.

1. Import this repository into Vercel.
2. Add `OPENAI_API_KEY` as a server-side Environment Variable in Vercel. Never put the key in frontend code or commit it to GitHub.
3. Deploy the project.

The API key is required for live AI responses. OpenAI API usage may incur charges; have a parent or guardian help with account and billing setup.
