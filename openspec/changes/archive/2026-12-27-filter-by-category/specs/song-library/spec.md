## ADDED Requirements

### Requirement: Categories
The app SHALL offer all categories that the song files name, sorted alphabetically, and list only the songs of the chosen one. A song MAY belong to several categories. The search SHALL work within the chosen category.

#### Scenario: Choosing a category
- **WHEN** a person chooses a category
- **THEN** only its songs are listed, and one tap shows all songs again

#### Scenario: Returning from a song
- **WHEN** a person opens a song from a category and goes back
- **THEN** the same category is still chosen

#### Scenario: Nothing found within a category
- **WHEN** no song of the chosen category matches the search
- **THEN** the app says so and names the category

#### Scenario: Songs without categories
- **WHEN** no song names a category
- **THEN** the app offers no choice
