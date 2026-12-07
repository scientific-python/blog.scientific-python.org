.PHONY: help prepare teams teams-clean html serve clean
.DEFAULT_GOAL := help

PYTHON ?= python3

# Add help text after each target name starting with '\#\#'
help:   ## show this help
	@echo -e "Help for this makefile\n"
	@echo "Possible commands are:"
	@grep -h "##" $(MAKEFILE_LIST) | grep -v grep | sed -e 's/\(.*\):.*##\(.*\)/    \1: \2/'

prepare:
	pre-commit install || echo "Install 'pre-commit' in a Python environment with: 'pip install pre-commit'"
	myst --version || echo "Install MyST with: 'pip install -r requirements/build.txt'"

TEAMS_DIR = content/about
TEAMS = blog-editor-in-chief blog-editors blog-reviewers
TEAMS_QUERY = $(PYTHON) content/tools/team_query.py

$(TEAMS_DIR)/%.json:
	$(TEAMS_QUERY) --org scientific-python --team "$*" --output $(TEAMS_DIR)/$*.json

teams-clean:
	for team in $(TEAMS); do \
	  rm -f $(TEAMS_DIR)/$${team}.json ;\
	done

teams: ## generates team gallery pages
teams: | teams-clean $(patsubst %,$(TEAMS_DIR)/%.json,$(TEAMS))

html: ## Build site in `./content/_build/html`
html: prepare
	(cd content && myst build --html && $(PYTHON) tools/atom_feed.py)

serve: ## Serve site, typically on http://localhost:3000
serve: prepare
	(cd content && myst start)

clean: ## Remove built files
clean:
	rm -rf content/_build content/tags content/authors
