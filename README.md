# AI Data Infrastructure & Environmental Impact Project

This project explores the intersection of data center infrastructure, water stress, and drought conditions across the United States. It provides an interactive visualization of how the growth of AI and data processing facilities impacts local resources.

## Live Demo
The project is hosted via GitHub Pages. You can view the interactive map and data dashboard here:
**https://zhizheng28.github.io/AI_Infrastructure_Impact_Viz/**

## Project Structure
- **`/css`**: Styling for the web interface.
- **`/data`**: Contains processed JSON and CSV datasets, including data center locations and environmental metrics.
- **`/js`**: Logic for the interactive maps, data handling, and UI interactions.
- **`/utils`**: Python utility scripts used for the ETL (Extract, Transform, Load) process.
- **`data_centers_eda.ipynb`**: The primary exploratory data analysis notebook.
- **`index.html`**: The main entry point for the web application.

## In-Depth Analysis & EDA
While the web interface provides a high-level visual overview, the core data science work is located in:
**`data_centers_eda.ipynb`**

In this notebook, you will find:
- Detailed statistical breakdowns of data center density by county.
- Correlation analysis between water scarcity and infrastructure growth.
- Data cleaning steps and additional visualizations not present in the final web UI.

## How to Run Locally
To run the project on your local machine:
1. **Clone the repo:**
   ```bash
   git clone git@github.com:Zhizheng28/AI_Infrastructure_Impact_Viz.git
