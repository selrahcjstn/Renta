# Renta --- UI/UX Design System

## Claymorphism × Glassmorphism Design Direction

**Document type:** Product design specification\
**Version:** 1.0\
**Status:** Proposed visual direction\
**Product:** Location-based rental marketplace\
**Brand name:** Renta

------------------------------------------------------------------------

## 1. Design Vision

Create a polished, playful, premium-feeling rental marketplace that
makes finding nearby rental shops and items feel friendly and
effortless.

The visual language combines:

-   **Claymorphism** for expressive, soft, tactile elements: the mascot,
    selected controls, floating action buttons, illustrations, and
    occasional feature cards.
-   **Glassmorphism** for layered surfaces: navigation, map overlays,
    search panels, dialogs, filters, and floating information cards.
-   **Clean editorial layout** for content-heavy areas such as item
    details, shop profiles, rental terms, messages, and tracking
    history.

The interface should feel delightful without sacrificing clarity. The
product is a practical marketplace, so prices, dates, availability,
owner identity, and rental status must always be easy to read.

### Design principles

1.  **Discover locally:** Location and nearby availability are central
    to the experience.
2.  **Make it feel human:** Use a friendly animal mascot and warm
    microcopy.
3.  **Keep content clear:** Avoid placing important text on busy or
    transparent backgrounds.
4.  **Use depth with purpose:** Clay and glass effects should
    communicate hierarchy, not decorate every surface.
5.  **Make interactions rewarding:** Provide clear hover, pressed,
    selected, loading, success, and error states.
6.  **Be honest about transactions:** The app coordinates rentals;
    payment and physical handover happen directly between the parties.

------------------------------------------------------------------------

## 2. Brand Direction

### 2.1 Working brand

**Renta**

**Tagline:** Find. Rent. Connect.

Alternative tagline: **Rent smarter. Live better.**

The name is provisional and should be replaced consistently if the
product receives a different final name.

### 2.2 Brand personality

-   Friendly
-   Trustworthy
-   Curious
-   Helpful
-   Modern
-   Playful, but not childish
-   Local and community-oriented

### 2.3 Voice and microcopy

Use short, warm, direct language.

  -----------------------------------------------------------------------
  Context                             Recommended copy
  ----------------------------------- -----------------------------------
  Welcome                             Find what you need, right around
                                      you.

  Location permission                 Turn on location to discover rental
                                      shops nearby.

  No results                          Nothing nearby yet. Try a wider
                                      search area.

  Empty listings                      Your shop is ready. Add your first
                                      item to get started.

  Request sent                        Request sent! You can follow up in
                                      messages.

  Owner accepted                      Good news --- the owner accepted
                                      your request.

  Agreement                           Review the details together before
                                      meeting up.

  Payment reminder                    Payment is arranged directly with
                                      the owner.

  Completed                           All done! Your rental has been
                                      marked complete.

  Error                               That didn't work. Please try again.
  -----------------------------------------------------------------------

Avoid implying that the platform verifies offline payments or guarantees
the physical condition of rented items.

------------------------------------------------------------------------

## 3. Visual Identity

### 3.1 Color palette

Use a warm coral-red brand color supported by soft peach, lavender, warm
white, and charcoal. Red should identify primary actions and brand
moments, not dominate every screen.

  -----------------------------------------------------------------------
  Token                   Hex                     Usage
  ----------------------- ----------------------- -----------------------
  Brand / Primary         `#E9434B`               Primary buttons, active
                                                  navigation, key
                                                  highlights

  Primary Dark            `#C92F3A`               Pressed states, strong
                                                  emphasis

  Primary Soft            `#FF777B`               Soft accents, selected
                                                  chips

  Peach                   `#FFB7A5`               Warm backgrounds and
                                                  illustrations

  Peach Light             `#FFF0EB`               Page tint and subtle
                                                  surfaces

  Lavender                `#C9C4F4`               Secondary gradients and
                                                  discovery accents

  Lavender Light          `#EFEDFF`               Soft panels and empty
                                                  states

  Accent Gold             `#FFB547`               Ratings, highlights,
                                                  attention cues

  Success                 `#32A879`               Confirmed, completed,
                                                  available

  Warning                 `#E9A23B`               Pending, expiring,
                                                  needs attention

  Danger                  `#D94A55`               Rejected, destructive
                                                  actions, errors

  Text Primary            `#27242B`               Main text

  Text Secondary          `#716C78`               Supporting text

  Text Muted              `#9A95A1`               Hints and metadata

  Background              `#FAF8FC`               Main application
                                                  background

  Surface                 `#FFFFFF`               Cards and sheets

  Border                  `#EEEAF2`               Dividers and outlines
  -----------------------------------------------------------------------

### 3.2 Gradient tokens

Use gradients sparingly for hero areas, onboarding, mascot stages, and
selected decorative surfaces.

``` css
:root {
  --gradient-brand: linear-gradient(135deg, #F04B52 0%, #FF8B80 100%);
  --gradient-warm: linear-gradient(135deg, #FFF0EB 0%, #FFE1DC 100%);
  --gradient-discovery: linear-gradient(135deg, #F4EFFF 0%, #FFE9E7 100%);
  --gradient-lavender: linear-gradient(135deg, #DCD8FF 0%, #F4EFFF 100%);
  --gradient-glass: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.78),
    rgba(255, 255, 255, 0.42)
  );
}
```

### 3.3 Dark mode

Dark mode can be introduced after the MVP. Do not simply invert the
light palette. Define dedicated dark surfaces, text colors, glass
opacity, and shadow tokens. Preserve readable contrast and recognizable
brand actions.

------------------------------------------------------------------------

## 4. Typography

**Primary typeface:** Inter\
**Fallback:** system sans-serif

Use a clean, contemporary type scale. Headlines may be bold, but body
text should remain comfortable and restrained.

  Style           Size   Weight   Line height
  ------------ ------- -------- -------------
  Display        36 px      750          1.10
  H1             32 px      700          1.15
  H2             26 px      700          1.20
  H3             21 px      650          1.25
  H4             18 px      650          1.30
  Body Large     16 px      400          1.50
  Body           14 px      400          1.50
  Label          13 px      600          1.35
  Caption        12 px      400          1.40
  Micro          11 px      500          1.35

Rules: - Use tabular numerals for prices, distances, and dates. - Keep
long descriptions at a comfortable reading width. - Do not use
ultra-light font weights for essential information. - Avoid using more
than three font weights in one component.

------------------------------------------------------------------------

## 5. Layout and Spacing

Use a consistent 4 px spacing foundation.

  Token          Value
  ------------ -------
  `space-1`       4 px
  `space-2`       8 px
  `space-3`      12 px
  `space-4`      16 px
  `space-5`      20 px
  `space-6`      24 px
  `space-8`      32 px
  `space-10`     40 px
  `space-12`     48 px
  `space-16`     64 px

### Corner radius

  Token              Value Usage
  --------------- -------- --------------------------------
  `radius-sm`        10 px Small inputs and chips
  `radius-md`        14 px Buttons and compact cards
  `radius-lg`        20 px Standard cards
  `radius-xl`        26 px Feature cards and sheets
  `radius-2xl`       32 px Hero panels and large overlays
  `radius-pill`     999 px Pills, tags, avatar status

### Responsive layout

-   **Mobile:** Primary design target; one-column content and bottom
    navigation.
-   **Tablet:** Two-column discovery and owner dashboards where useful.
-   **Desktop:** Wider search layouts, side navigation for dashboards,
    and multi-column shop/item grids.
-   Use a centered max-width content container on large screens.
-   Keep touch targets at least 44 × 44 px.
-   Avoid horizontal scrolling for essential workflows.

------------------------------------------------------------------------

## 6. Claymorphism Specification

Claymorphism should make selected elements look soft, rounded, and
tactile.

### Appropriate use

-   Mascot and mascot reactions
-   Onboarding illustrations
-   Primary floating action button
-   Selected category icons
-   Small decorative 3D objects
-   Empty states
-   Occasional feature or promotional cards

### Avoid using clay effects on

-   Every item card
-   Long text sections
-   Tables and admin data grids
-   Form fields that need precise focus indicators
-   Dense rental agreements
-   Message histories

### Clay surface recipe

Use a soft base color, broad diffused shadows, a subtle highlight, and
rounded geometry.

``` css
.clay-surface {
  background: #FFF7F4;
  border-radius: 24px;
  box-shadow:
    10px 10px 24px rgba(190, 145, 145, 0.16),
    -8px -8px 22px rgba(255, 255, 255, 0.92),
    inset 1px 1px 2px rgba(255, 255, 255, 0.85);
}

.clay-button {
  border: 0;
  border-radius: 18px;
  color: #fff;
  background: linear-gradient(145deg, #F45B61, #D93440);
  box-shadow:
    0 8px 16px rgba(217, 52, 64, 0.22),
    inset 0 2px 2px rgba(255, 255, 255, 0.28);
  transition: transform 180ms ease, box-shadow 180ms ease;
}

.clay-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 22px rgba(217, 52, 64, 0.25);
}

.clay-button:active {
  transform: translateY(1px) scale(0.985);
  box-shadow: 0 3px 8px rgba(217, 52, 64, 0.2);
}
```

Do not use shadows as the only way to communicate focus or selection.

------------------------------------------------------------------------

## 7. Glassmorphism Specification

Glassmorphism should provide layered context while preserving
legibility.

### Appropriate use

-   Floating map search bar
-   Map filter panel
-   Map location preview
-   Bottom sheets
-   Modal backgrounds
-   Floating navigation surfaces
-   Small overlay cards on image previews
-   Contextual action panels

### Glass surface recipe

``` css
.glass-surface {
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.78);
  border-radius: 24px;
  box-shadow: 0 12px 36px rgba(49, 37, 67, 0.10);
  backdrop-filter: blur(18px) saturate(145%);
  -webkit-backdrop-filter: blur(18px) saturate(145%);
}
```

### Glass rules

-   Maintain sufficient contrast between text and the surface behind it.
-   Use a mostly opaque fallback when backdrop blur is unavailable.
-   Do not place long paragraphs over moving maps or busy photographs.
-   Avoid stacking multiple blurred panels on top of each other.
-   Keep essential controls visible even if the glass effect is
    unsupported.
-   Provide a solid surface alternative for reduced-performance devices.

------------------------------------------------------------------------

## 8. Signature Mascot

### 8.1 Character concept: Pip the Fox

**Working name:** Pip\
**Species:** Small, friendly fox\
**Role:** Rental discovery companion and helpful guide

Pip is a warm, curious fox who helps users find nearby rental shops,
explore items, and understand each step of a rental. A fox communicates
curiosity and exploration, which fits a location-based discovery
product.

### 8.2 Visual appearance

-   Soft orange and peach fur.
-   Cream muzzle, cheeks, and belly.
-   Large expressive eyes.
-   Rounded head and compact body.
-   Oversized soft ears and fluffy tail.
-   Small red scarf with the brand mark.
-   Optional tiny crossbody bag for discovery/adventure scenes.
-   Smooth, premium 3D clay-like material.
-   Soft studio lighting and subtle contact shadow.
-   Friendly proportions; avoid an overly childish or overly realistic
    look.

### 8.3 Mascot states and usage

  -----------------------------------------------------------------------
  State                   Expression / pose       App context
  ----------------------- ----------------------- -----------------------
  Default                 Friendly smile and      Home and general
                          relaxed wave            guidance

  Discovering             Holding a map pin or    Nearby shops and search
                          looking through a small 
                          map                     

  Searching               Curious expression with Search loading or no
                          magnifying glass        exact match

  Excited                 Happy pose with raised  Request accepted or
                          paws                    successful action

  Thinking                Paw near chin           Tips and decision
                                                  support

  Waiting                 Sitting calmly with a   Pending rental request
                          small clock             

  Success                 Celebratory pose with a Agreement confirmed or
                          check symbol            rental completed

  Error                   Concerned but           Recoverable error
                          reassuring expression   

  Empty state             Looking into an empty   No listings or no
                          box or map              messages

  Sleepy                  Curled up with tail     Inactive or quiet state
                          around body             
  -----------------------------------------------------------------------

### 8.4 Mascot behavior

-   Use small, purposeful motions: blink, tail sway, gentle float, wave,
    and reaction.
-   Keep the mascot out of the way of important controls.
-   Use a small mascot on onboarding and empty states; use compact
    reactions in regular workflows.
-   Do not show a large mascot on every screen.
-   Never use mascot expressions to shame users or imply fault.
-   Respect reduced-motion settings.
-   The mascot is decorative and supportive; it must not be the only way
    to communicate a status or instruction.

### 8.5 Asset requirements

Create transparent PNG or WebP assets for: - Full-body default pose -
Discovering pose - Thinking pose - Happy/success pose - Waiting pose -
Error/reassurance pose - Empty-state pose

Also create a small square app/avatar version. Keep the character's
proportions, scarf, colors, and facial features consistent across all
poses.

------------------------------------------------------------------------

## 9. Iconography and Imagery

### Icons

Use one consistent outline icon family, such as Lucide, with: - 1.75--2
px stroke - Rounded line caps - Consistent 20 px and 24 px sizes -
Filled variants only for active navigation or key status symbols

Avoid mixing emoji, unrelated icon packs, and different stroke weights.

### Item imagery

-   Use real, high-quality item photos supplied by owners.
-   Prefer consistent aspect ratios in listing cards.
-   Use neutral backgrounds where possible.
-   Crop images without hiding important item details.
-   Show a clear placeholder if an owner has not uploaded a photo.
-   Do not use generated imagery as if it were a real item listing.

### Shop imagery

Use shop photos or owner-uploaded storefront images. Display map
location separately from the shop cover photo.

------------------------------------------------------------------------

## 10. Component Design Specifications

### 10.1 Primary button

-   Brand gradient background.
-   White semibold label.
-   48--52 px height.
-   14--18 px radius.
-   Soft red shadow.
-   Optional leading or trailing icon.
-   Clear disabled, loading, hover, focus, and pressed states.

### 10.2 Secondary button

-   White or warm neutral surface.
-   Soft border.
-   Dark text.
-   Smaller or no shadow.
-   Used for actions such as Cancel, Back, and View details.

### 10.3 Icon button

-   44--48 px square touch area.
-   Rounded 14--16 px container.
-   Neutral or glass surface.
-   Visible tooltip or accessible label where needed.

### 10.4 Search bar

-   Height: 52--56 px.
-   Rounded pill or 18 px radius.
-   Search icon on the left.
-   Clear action when text exists.
-   Optional filter action on the right.
-   Glass style only when floating over a map or hero background;
    otherwise use a solid surface.

### 10.5 Category chip

-   Compact pill shape.
-   Icon and label.
-   Neutral default state.
-   Selected state uses a light brand tint and stronger text.
-   Horizontal scrolling is acceptable for secondary category shortcuts,
    but all categories must remain accessible through a full filter
    view.

### 10.6 Item card

-   White surface with 20--24 px radius.
-   Large image at the top.
-   Favorite action overlaid on the image.
-   Item name, price, rate unit, and shop name.
-   Approximate distance when location is available.
-   Availability label.
-   Subtle border and restrained shadow.
-   Entire card opens the item details; nested buttons must remain
    independently operable.

### 10.7 Shop card

-   Shop thumbnail or cover.
-   Shop name and type.
-   Approximate distance.
-   Location label.
-   Rating only when based on real reviews.
-   Number of active listings, if available.
-   View Shop action.

### 10.8 Floating map card

-   Glass surface with blur.
-   Shop thumbnail, name, distance, and item count.
-   Small pointer or map-pin connection.
-   Tap opens the shop profile.
-   Do not obscure map controls or the user's location indicator.

### 10.9 Bottom navigation

Mobile primary navigation: 1. Home 2. Explore / Map 3. Messages 4.
Rentals 5. Profile

Use a floating rounded container with a white or lightly translucent
surface. Active tab uses the brand color and a clear label. Show unread
message count with a small badge.

### 10.10 Status chips

  Status                 Suggested treatment
  ---------------------- ---------------------
  Available              Soft green
  Unavailable            Neutral gray
  Pending                Soft amber
  Accepted               Soft blue or green
  Agreement pending      Soft lavender
  Confirmed              Soft green
  Ongoing                Soft blue
  Overdue                Soft red
  Completed              Muted green
  Rejected / Cancelled   Muted red

Always pair color with text or an icon; never communicate status through
color alone.

### 10.11 Form fields

-   Solid light surface for readability.
-   48--54 px control height.
-   14--16 px radius.
-   Visible label above the field.
-   Clear helper and error text.
-   Strong keyboard focus ring.
-   Never rely only on placeholder text as the field label.

### 10.12 Dialogs and bottom sheets

-   White or high-opacity glass surface.
-   24--28 px radius.
-   Dimmed background overlay.
-   Clear title, content, and actions.
-   Mobile dialogs should become bottom sheets when appropriate.
-   Destructive actions require a clear confirmation step.

------------------------------------------------------------------------

## 11. Interaction and Motion System

The app should feel responsive and tactile, but motion must support
understanding.

### Timing tokens

  Token               Duration Use
  ----------------- ---------- --------------------------------------
  `motion-fast`         120 ms Button press, icon response
  `motion-normal`       200 ms Hover, chip selection, card response
  `motion-medium`       280 ms Bottom sheet, menu, modal
  `motion-slow`         420 ms Onboarding and large transitions

### Easing

``` css
:root {
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-enter: cubic-bezier(0, 0, 0.2, 1);
  --ease-exit: cubic-bezier(0.4, 0, 1, 1);
  --ease-bounce: cubic-bezier(0.2, 0.8, 0.2, 1.15);
}
```

### Required interactions

-   Buttons lift slightly on hover and compress on press.
-   Item cards lift subtly on hover; avoid large movement that causes
    layout shifts.
-   Favorite buttons animate between outline and filled states.
-   Filter chips animate their background and border.
-   Search suggestions appear in a controlled dropdown.
-   Map pins respond to selection and update the selected shop preview.
-   Bottom sheets slide up and support swipe-to-dismiss where
    appropriate.
-   Message bubbles appear without shifting the entire conversation
    unexpectedly.
-   New messages show a subtle arrival transition.
-   Rental timelines animate the active step when status changes.
-   Successful actions show a concise toast and optional small mascot
    reaction.
-   Loading states use skeletons or restrained progress indicators.
-   Avoid infinite animations except subtle decorative effects that do
    not distract.

### Reduced motion

When `prefers-reduced-motion: reduce` is active: - Remove floating and
bouncing loops. - Reduce large transitions to short fades. - Keep all
state changes understandable without motion.

------------------------------------------------------------------------

## 12. Screen-by-Screen Art Direction

### 12.1 Welcome / onboarding

**Goal:** Explain the value quickly and request location permission with
context.

-   Soft peach-to-lavender gradient background.
-   Large Pip mascot illustration.
-   Short headline: "Find what you need, right around you."
-   Primary CTA: Get Started.
-   Secondary CTA: Sign In.
-   Location explanation before the permission prompt.
-   Skip or manual location option where appropriate.

### 12.2 Home / discovery

**Goal:** Make local discovery the primary action.

Layout: 1. Greeting and compact Pip avatar. 2. Current selected location
with change action. 3. Search bar for items or shops. 4. Category
shortcuts. 5. Nearby shops section. 6. Popular items or recently added
listings. 7. Map preview or Explore Map CTA. 8. Bottom navigation.

Use solid item cards for readability. Use glass only for floating
search/map controls.

### 12.3 Explore map

**Goal:** Help renters understand where providers are.

-   Full map canvas.
-   Floating glass search bar.
-   Radius and category filter controls.
-   Custom brand map pins.
-   Selected pin expands into a floating shop card.
-   Optional list/map toggle.
-   Location permission fallback to manual search.
-   Keep map attribution and provider-required controls visible.

### 12.4 Search results

**Goal:** Make comparison easy.

-   Search query at top.
-   Filter and sort controls.
-   Result count.
-   List/grid toggle where useful.
-   Item cards with photo, title, price unit, provider, distance, and
    availability.
-   Empty state with Pip suggesting a wider radius or different keyword.

### 12.5 Shop profile

**Goal:** Build confidence and help users explore a provider.

-   Shop cover photo.
-   Shop avatar/logo.
-   Shop name and provider type.
-   Location and approximate distance.
-   About section and operating hours.
-   Contact/message action.
-   Tabs or segmented sections: Items, Reviews, About.
-   Item listing grid.
-   Show only verified or supported trust indicators; do not invent
    verification badges.

### 12.6 Item details

**Goal:** Present all important rental information before a request.

-   Large image gallery.
-   Item name and category.
-   Rental rate with clear unit.
-   Availability information.
-   Shop/owner card and location.
-   Description and rental conditions.
-   Rental date selector.
-   Message Owner action.
-   Rent Request primary action.
-   Clearly explain that payment and physical handover are arranged
    directly with the owner.

### 12.7 Messaging

**Goal:** Make direct coordination easy.

-   Clear conversation header with shop/owner identity.
-   Optional linked item or rental request context card.
-   Readable message bubbles.
-   Timestamps and unread state.
-   Text composer with send action.
-   Report/block options in conversation details.
-   Keep the chat focused; do not use glass behind every message bubble.

### 12.8 Rental request

**Goal:** Capture the renter's intended dates and details.

-   Item summary card.
-   Start and end date/time.
-   Rental rate and estimated amount.
-   Optional message to owner.
-   Review details before submission.
-   Clear note that the estimate is not an in-app payment or charge.

### 12.9 Agreement review

**Goal:** Ensure both parties acknowledge the same arrangement.

-   Structured summary of item, dates, rate, estimated total, and
    conditions.
-   Meeting/pickup arrangement.
-   Offline payment notice.
-   Agreement version and last updated time.
-   Separate renter and owner acknowledgment states.
-   Confirm action only for the signed-in party.
-   If details change, visibly mark the agreement as needing renewed
    acknowledgment.

Use a clean, document-like solid surface rather than decorative glass.

### 12.10 Rental tracking

**Goal:** Show the current state and next action.

-   Item and shop summary.
-   Status timeline.
-   Rental dates and agreed terms.
-   Handover and return confirmation actions.
-   Message owner action.
-   Overdue warning when applicable.
-   Completion state with Pip celebration.

### 12.11 Owner dashboard

**Goal:** Help providers manage requests and inventory efficiently.

-   Summary cards: active listings, pending requests, ongoing rentals.
-   Recent requests.
-   Quick Add Item action.
-   Listing management.
-   Availability controls.
-   Rental status overview.
-   Messages and notifications.
-   Use restrained clay accents for summary cards; keep tables and
    operational lists clean.

### 12.12 Add / edit item

Fields: - Item name - Category - Description - Photos - Rental price -
Rate unit - Availability - Rental conditions - Optional deposit/terms -
Publish status

Use a step-based form on mobile if the form becomes long. Provide a
preview before publishing.

### 12.13 Profile and settings

-   Profile image/avatar.
-   Personal information.
-   Provider profile shortcut for owners.
-   Saved items if supported.
-   Notification settings.
-   Location preferences.
-   Privacy and account settings.
-   Help, report, and sign out.

### 12.14 Admin dashboard

The admin interface should share the brand palette but prioritize
information density and clarity.

-   Solid surfaces rather than heavy glass.
-   Clear tables and filters.
-   Consistent status chips.
-   Strong confirmation dialogs for destructive actions.
-   Responsive sidebar navigation.
-   Audit history and moderation tools.

------------------------------------------------------------------------

## 13. Empty, Loading, Error, and Success States

Every major screen needs deliberate system states.

  -----------------------------------------------------------------------
  State                   Visual treatment        Example
  ----------------------- ----------------------- -----------------------
  Loading                 Skeleton cards or       Loading nearby shops
                          subtle spinner          

  Empty                   Pip illustration and    No items found
                          helpful CTA             

  Error                   Clear message and retry Could not load listings
                          action                  

  Success                 Toast plus optional     Request submitted
                          small mascot reaction   

  Offline                 Persistent but          You're offline
                          unobtrusive banner      

  Permission denied       Explanation and manual  Choose a location
                          fallback                manually

  No image                Neutral branded         Item photo unavailable
                          placeholder             

  Unavailable             Muted image and         Not available for these
                          explicit label          dates
  -----------------------------------------------------------------------

Do not use animation as the only feedback. Every state must have
readable text.

------------------------------------------------------------------------

## 14. Accessibility and Usability

-   Meet WCAG 2.2 AA contrast targets for text and essential controls.
-   Use visible keyboard focus states.
-   Provide accessible names for icon-only buttons.
-   Ensure map discovery has an equivalent list view.
-   Support keyboard navigation on web.
-   Use semantic headings and form labels.
-   Avoid tiny text on glass surfaces.
-   Do not encode status using color alone.
-   Support reduced motion.
-   Ensure touch targets are at least 44 × 44 px.
-   Test with screen readers and browser zoom.
-   Make error messages specific and actionable.

------------------------------------------------------------------------

## 15. Design Tokens --- CSS Starter

The following CSS is a starting point for a web implementation. Adapt
tokens to the component system and framework in use.

``` css
:root {
  /* Brand */
  --color-primary: #E9434B;
  --color-primary-dark: #C92F3A;
  --color-primary-soft: #FF777B;
  --color-peach: #FFB7A5;
  --color-peach-light: #FFF0EB;
  --color-lavender: #C9C4F4;
  --color-lavender-light: #EFEDFF;
  --color-accent: #FFB547;

  /* Semantic */
  --color-success: #32A879;
  --color-warning: #E9A23B;
  --color-danger: #D94A55;

  /* Text and surfaces */
  --color-text: #27242B;
  --color-text-secondary: #716C78;
  --color-text-muted: #9A95A1;
  --color-background: #FAF8FC;
  --color-surface: #FFFFFF;
  --color-border: #EEEAF2;

  /* Radius */
  --radius-sm: 10px;
  --radius-md: 14px;
  --radius-lg: 20px;
  --radius-xl: 26px;
  --radius-2xl: 32px;
  --radius-pill: 999px;

  /* Shadows */
  --shadow-card: 0 8px 24px rgba(49, 37, 67, 0.07);
  --shadow-floating: 0 14px 36px rgba(49, 37, 67, 0.12);
  --shadow-clay:
    10px 10px 24px rgba(190, 145, 145, 0.16),
    -8px -8px 22px rgba(255, 255, 255, 0.92),
    inset 1px 1px 2px rgba(255, 255, 255, 0.85);

  /* Motion */
  --duration-fast: 120ms;
  --duration-normal: 200ms;
  --duration-medium: 280ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);

  /* Layout */
  --page-gutter: 20px;
  --content-max: 1200px;
}

body {
  margin: 0;
  color: var(--color-text);
  background: var(--color-background);
  font-family: Inter, ui-sans-serif, system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}

.surface-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-card);
}

.glass-panel {
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.78);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-floating);
  backdrop-filter: blur(18px) saturate(145%);
  -webkit-backdrop-filter: blur(18px) saturate(145%);
}

.clay-panel {
  background: #FFF7F4;
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-clay);
}

.primary-button {
  min-height: 48px;
  padding: 0 22px;
  color: #fff;
  background: linear-gradient(135deg, #F04B52, #D93440);
  border: 0;
  border-radius: var(--radius-md);
  box-shadow: 0 8px 16px rgba(217, 52, 64, 0.22);
  font: inherit;
  font-weight: 650;
  transition:
    transform var(--duration-normal) var(--ease-standard),
    box-shadow var(--duration-normal) var(--ease-standard);
}

.primary-button:hover {
  transform: translateY(-2px);
}

.primary-button:active {
  transform: translateY(1px) scale(0.985);
}

:focus-visible {
  outline: 3px solid rgba(233, 67, 75, 0.38);
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

@media (max-width: 640px) {
  :root {
    --page-gutter: 16px;
  }
}
```

------------------------------------------------------------------------

## 16. Implementation Guidance

### Component organization

Suggested reusable UI components:

``` text
components/
├── brand/
│   ├── BrandLogo
│   └── PipMascot
├── buttons/
│   ├── PrimaryButton
│   ├── SecondaryButton
│   └── IconButton
├── surfaces/
│   ├── GlassPanel
│   ├── ClayPanel
│   └── SurfaceCard
├── navigation/
│   ├── BottomNavigation
│   └── DesktopSidebar
├── discovery/
│   ├── SearchBar
│   ├── CategoryChip
│   ├── ItemCard
│   ├── ShopCard
│   ├── MapPin
│   └── MapPreviewCard
├── rental/
│   ├── RentalRequestCard
│   ├── AgreementSummary
│   ├── AgreementAcknowledgment
│   ├── RentalTimeline
│   └── RentalStatusChip
├── messaging/
│   ├── ConversationListItem
│   ├── MessageBubble
│   └── MessageComposer
└── feedback/
    ├── Toast
    ├── Skeleton
    ├── EmptyState
    └── ErrorState
```

### Implementation rules

1.  Build tokens before individual screens.
2.  Build and test buttons, fields, cards, chips, navigation, and
    overlays as reusable components.
3.  Use the same spacing, radius, typography, and status tokens across
    the app.
4.  Keep marketplace data components visually consistent.
5.  Separate decorative effects from business logic.
6.  Ensure every interaction has a real behavior; do not ship decorative
    controls that appear clickable but do nothing.
7.  Use real listing data and real shop photos in production.
8.  Test the design on small mobile screens before polishing desktop
    layouts.
9.  Test glass surfaces on browsers that do not support backdrop blur.
10. Keep the owner dashboard operational and efficient rather than
    overly decorative.

------------------------------------------------------------------------

## 17. Design Quality Checklist

### Visual consistency

-   [ ] Brand colors use the defined tokens.
-   [ ] Typography uses the defined type scale.
-   [ ] Cards and controls use consistent radii.
-   [ ] Clay effects are reserved for selected elements.
-   [ ] Glass effects are used only where layering is useful.
-   [ ] Icons come from one consistent icon family.
-   [ ] Mascot poses use consistent character design.

### Interaction

-   [ ] Buttons have hover, focus, pressed, disabled, and loading
    states.
-   [ ] Inputs have focus, validation, and error states.
-   [ ] Cards and map pins respond to selection.
-   [ ] Bottom sheets and dialogs can be dismissed accessibly.
-   [ ] Notifications and status updates are clear.
-   [ ] Reduced-motion preferences are respected.

### Product clarity

-   [ ] Rental prices show their rate unit.
-   [ ] Shop distance is labeled as approximate when appropriate.
-   [ ] Item availability is visible.
-   [ ] Payment is clearly described as offline/direct between parties.
-   [ ] Agreement acknowledgment is distinct from payment confirmation.
-   [ ] Rental status is understandable without relying on color alone.

### Accessibility and responsiveness

-   [ ] Touch targets meet minimum size.
-   [ ] Text contrast is sufficient.
-   [ ] Keyboard focus is visible.
-   [ ] Map has a list alternative.
-   [ ] Mobile, tablet, and desktop layouts are tested.
-   [ ] Empty, loading, error, and success states are designed.

------------------------------------------------------------------------

## 18. Final Design Direction

Renta should feel like a modern local discovery app with a memorable
personality: soft clay-inspired mascot moments, elegant glass overlays,
warm colors, clear item photography, and crisp information hierarchy.

The visual experience should make users enjoy exploring, while the
functional experience should make it easy to compare items, contact
owners, agree on rental details, and track the rental from request to
return.

**Design signature:** Warm coral identity + peach/lavender atmosphere +
selective claymorphism + purposeful glassmorphism + Pip the Fox mascot.

**Product promise:** Find nearby. Talk directly. Rent with clarity.
