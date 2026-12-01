# Schedule project checks on minute boundaries

The checker selects all enabled projects that are due at second zero of each minute, according to their configured intervals in whole minutes. It checks those projects in sequence and runs one request per selected proxy concurrently within each project. This bounds concurrent requests to a single project's probe count and measures the project's networks in the same time window.

If a pass is still active at a minute boundary, the checker starts the next pass at the first free minute boundary. It checks each overdue project once in that pass.
