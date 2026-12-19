# Rove

The map stays in the layout. A transparent route boundary contains one bottom-aligned `[data-panel]` with an opaque background and a wrapper around its content. The taller panel slides underneath the shorter one as the old content fades, then the new content appears. Use the same bottom edge, width and surface color on both routes. Clip overflow in the layout.

Tap the destination field to open a full-screen, local search with `container()`. Choose a result to update the route and its estimated fares. Tap the handle or swipe it up to show ride options with `panel()`. Dragging down returns to the route. The named buttons are keyboard alternatives. Review a selected tier with `drill()` and go back to change it. The demo layout keeps the destination and vehicle selection while its pages change.

The five destination pins also select a location directly. Open Directions to compare two example routes and move through the three steps. The trip state keeps the chosen route, destination and tier. Tap the pickup row to adjust the pickup by moving the map under a fixed target. Release to snap to the nearest of five sample curb stops, or select one with the arrows. Cancel discards the draft pickup.

This is a simulated fare comparison. No requests, payments, geolocation or map credentials are involved. The vehicle artwork was generated for this example. The static map uses [San Francisco street centerlines](https://data.sf.gov/Geographic-Locations-and-Boundaries/Streets-Active-and-Retired/3psu-pn9h) from the City and County of San Francisco under the Open Data Commons Public Domain Dedication and License. The route, shoreline, parks, estimates and labels are illustrative.
