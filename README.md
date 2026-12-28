# Portrait Score
Private browser app. Uses a quantized CLIP model through Transformers.js for a zero-shot visual estimate; five ordered textual attractiveness labels are converted to an expected 0–10 score. This is not calibrated to a population or a validated attractiveness scale. Adults upload only their own photo; image processing is entirely local to the browser. The first run needs internet access to download the open model and inference library. No API key or server storage. Model: Xenova/clip-vit-base-patch32 (OpenAI CLIP); runtime @xenova/transformers 2.17.2.

## GitHub Pages
In repository Settings → Pages, choose Deploy from a branch, select main and / (root), then Save. The first model download can take a minute or more. No build or backend is required.
