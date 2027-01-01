## ADDED Requirements

### Requirement: Return to the segno
The app SHALL play a song from the segno to "Fine" after the last whole verse if its notation says "D.S. al Fine". Verses that have words only from the segno on SHALL start there and count as verses. Without such verses, the refrain SHALL be played once and named as the refrain.

#### Scenario: Verse without words before the segno
- **WHEN** a song has three whole verses and two verses with words only from the segno on
- **THEN** the fourth and the fifth verse start at the segno, and are shown as verse 4 and 5 of 5

#### Scenario: All verses are whole
- **WHEN** the last verse of a song with "D.S. al Fine" ends and every verse has words before the segno
- **THEN** the refrain is played once more and named in place of the verse

### Requirement: Highlighting of repeats
The app SHALL highlight every pass of a repeat in the order in which it sounds.

#### Scenario: Three passes
- **WHEN** a section with the endings "1,2" and "3" is played
- **THEN** the highlighting returns to its start twice and reaches the third ending in the third pass
