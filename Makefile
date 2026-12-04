.PHONY: help prepare teams teams-clean html serve myst-html myst-serve clean
.DEFAULT_GOAL := help

PYTHON ?= python3

# Add help text after each target name starting with '\#\#'
help:   ## show this help
	@echo -e "Help for this makefile\n"
	@echo "Possible commands are:"
	@grep -h "##" $(MAKEFILE_LIST) | grep -v grep | sed -e 's/\(.*\):.*##\(.*\)/    \1: \2/'

prepare:
	git submodule update --init --recursive
	pre-commit install || echo "Install 'pre-commit' in a Python environment with: 'pip install pre-commit'"
	hugo version || echo "Install Hugo from: https://gohugo.io"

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

html: ## Build site in `./public`
html: prepare
	hugo

serve: ## Serve site, typically on http://localhost:1313
serve: prepare
	@hugo --printI18nWarnings server

myst-html: ## Build MyST site in `./content/_build/html`
myst-html:
	(cd content && myst build --html && $(PYTHON) tools/atom_feed.py)

myst-serve: ## Serve MyST site, typically on http://localhost:3000
myst-serve:
	(cd content && myst start)

clean: ## Remove built files
clean:
	rm -rf public content/_build content/tags content/authors
