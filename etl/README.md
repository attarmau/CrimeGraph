uv venv
uv run etl_to_janusgraph.py
uv add <module>
uc pip freeze > requirements.txt
ruff check .
uv run ruff check --fix

uvx ty check .