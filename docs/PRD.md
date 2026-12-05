# Product Requirements Document (PRD)

## Location-Based Rental Marketplace

**Document status:** Draft\
**Version:** 1.0\
**Date:** November 21, 2026

------------------------------------------------------------------------

## 1. Product Overview

### 1.1 Product concept

The Location-Based Rental Marketplace is a platform that connects people
who need to rent items with individuals and rental shops that offer
items for rent.

Owners can create a shop profile, publish rental listings, manage item
availability, receive rental requests, communicate with renters, and
track rentals. Renters can discover nearby shops, search and browse
rentable items, contact owners, submit rental requests, and track the
progress of their rentals.

The platform acts as a **discovery, communication, coordination, and
rental-tracking intermediary**. It does not process payments. Renters
and owners arrange payment and complete the physical handover or return
directly with each other.

### 1.2 Problem statement

Finding items to rent can be difficult because information is spread
across social media, messaging groups, and individual rental businesses.
Renters may not know which shops are nearby, what items are available,
how much they cost, or how to contact the owner.

Rental owners also need a simple way to publish their inventory, respond
to inquiries, organize requests, and keep track of items currently
rented out.

The platform provides one place to discover rental shops and items,
communicate with owners, and record rental arrangements.

### 1.3 Product vision

Make it easier for people to find, rent, and manage items locally by
connecting renters and rental providers through location-based discovery
and transparent rental coordination.

### 1.4 Product principles

-   **Local discovery first:** Help renters find relevant shops and
    items near a selected location.
-   **Simple listing:** Make it easy for owners to publish and maintain
    item listings.
-   **Direct communication:** Let renters and owners discuss details
    before confirming an arrangement.
-   **No in-app payment:** Payment is handled directly between the
    renter and owner.
-   **Traceable rental activity:** Record requests, confirmations,
    handovers, returns, and status changes.
-   **Clear responsibility:** Make it clear that the platform
    facilitates connections and records confirmations but does not
    handle or guarantee offline payments or physical transactions.

------------------------------------------------------------------------

## 2. Goals and Non-Goals

### 2.1 Goals

1.  Allow renters to discover nearby rental shops and items.
2.  Allow renters to search by item name, category, location, and other
    useful filters.
3.  Allow owners to create a shop profile and manage rental listings.
4.  Allow renters to send rental requests with preferred dates and
    relevant details.
5.  Provide private messaging between renters and owners.
6.  Allow both parties to acknowledge the rental arrangement.
7.  Track the rental lifecycle from request through return and
    completion.
8.  Give administrators tools to manage users, shops, listings, and
    reports.
9.  Maintain a record of rental activity without processing payments.

### 2.2 Non-goals for the initial release

The MVP will not include:

-   Online payment processing, wallet balances, escrow, or automatic
    payouts.
-   Automatic refunds or payment disputes.
-   Delivery, courier, or logistics booking.
-   Insurance or guarantees for rented items.
-   Automated identity verification through third-party identity
    providers.
-   Automated legal contract generation or claims that an in-app
    acknowledgment is a legally binding contract.
-   Auctions, bidding, or item selling.
-   Complex multi-branch enterprise inventory management.
-   Dynamic pricing or AI-powered recommendations.

These may be considered for future versions after validating the core
marketplace.

------------------------------------------------------------------------

## 3. Target Users and Roles

### 3.1 Renter

A person who wants to find and rent an item.

**Needs:** - Find rental shops and items nearby. - Compare item
descriptions and rental rates. - Check availability. - Ask owners
questions. - Submit and track rental requests. - Keep a record of agreed
rental details.

### 3.2 Owner / Rental Provider

An individual or business that offers items for rent.

For the MVP, an owner account manages a shop or rental-provider profile
and its listings. The platform should allow the provider profile to
identify whether it represents an individual owner or a registered
business.

**Needs:** - Create and manage a provider profile. - Publish items with
photos, descriptions, rates, and availability. - Receive and respond to
rental requests. - Communicate with renters. - Record agreement,
handover, and return confirmations. - Track active and past rentals.

### 3.3 Administrator

A platform operator responsible for maintaining the marketplace.

**Needs:** - Manage users and provider profiles. - Review reported
shops, listings, and messages when authorized by policy. - Moderate
inappropriate or misleading content. - Suspend accounts or listings when
necessary. - View platform activity and basic operational metrics.

### 3.4 Role permissions

  Capability                        Renter   Owner               Admin
  -------------------------------- -------- ------- --------------------------------
  Browse public shops and items      Yes      Yes                 Yes
  Send rental request                Yes      No                   No
  Manage own shop profile             No      Yes              As needed
  Create and manage own listings      No      Yes              As needed
  Respond to rental requests          No      Yes              As needed
  Message other party                Yes      Yes    Only for authorized moderation
  Confirm rental arrangement         Yes      Yes                  No
  Track own rentals                  Yes      Yes       View for administration
  Manage users and reports            No      No                  Yes

A user may act as both a renter and an owner if the product allows them
to create a provider profile using the same account.

------------------------------------------------------------------------

## 4. Core User Journeys

### 4.1 Renter journey

1.  Register or log in.
2.  Grant location permission or manually select a location.
3.  Browse nearby shops or search for a specific item.
4.  Apply filters such as category, distance, and price.
5.  Open an item listing.
6.  Review the item's details, rental rate, provider information,
    location, and availability.
7.  Message the owner if clarification is needed.
8.  Select preferred rental and return dates.
9.  Submit a rental request.
10. Receive the owner's response.
11. Discuss and finalize details through messaging.
12. Review the final rental details and acknowledge the arrangement.
13. Meet the owner and handle payment and item handover directly.
14. Track the rental status.
15. Confirm return and completion when the item is returned.
16. Optionally submit a review or report an issue.

### 4.2 Owner journey

1.  Register or log in.
2.  Create a provider/shop profile.
3.  Add shop name, description, contact details, address, and map
    location.
4.  Add rental items with photos, descriptions, categories, rates, and
    availability.
5.  Publish listings.
6.  Receive rental requests.
7.  Review the requested dates and renter details.
8.  Accept, reject, or ask the renter to discuss details.
9.  Communicate with the renter.
10. Confirm the final arrangement.
11. Meet the renter and handle payment and handover directly.
12. Record that the item has been released.
13. Update the rental when the item is returned.
14. Review rental history and manage future availability.

### 4.3 Admin journey

1.  Log in to the admin dashboard.
2.  View platform summaries and recent activity.
3.  Search users, shops, listings, and rental records.
4.  Review reported content or accounts.
5.  Take appropriate moderation action.
6.  Review audit records for important administrative actions.

------------------------------------------------------------------------

## 5. Functional Requirements

Priority definitions:

-   **Must:** Required for the MVP.
-   **Should:** Important, but may follow the first usable release.
-   **Could:** Optional enhancement.

### 5.1 Authentication and account management

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  AUTH-01                 Users can register      Must
                          using the supported     
                          account credentials.    

  AUTH-02                 Users can log in and    Must
                          log out securely.       

  AUTH-03                 Users can reset         Must
                          forgotten passwords.    

  AUTH-04                 Users can view and      Must
                          update their own        
                          profile.                

  AUTH-05                 Users can change their  Should
                          password.               

  AUTH-06                 Users can deactivate    Should
                          their account, subject  
                          to outstanding rental   
                          records and platform    
                          policy.                 

  AUTH-07                 The system enforces     Must
                          role-based access       
                          control.                

  AUTH-08                 A password sign-in from Should
                          a new browser is        
                          confirmed with a code   
                          sent by email.          
  -----------------------------------------------------------------------

**Password reset rules (implemented in the MVP, AUTH-03):**

-   "Forgot password?" on the sign-in page asks for an email. The answer
    is always the same ("If an account uses that email, we sent it a
    code and a link…"), so it never reveals whether an email has an
    account. Unknown, suspended and deactivated accounts get no email.
-   One email carries a 6-digit code (also in the subject, "482913 is
    your Renta password reset code") and a button. Either sets a new
    password:
    -   **Code:** typed on the Forgot password page with the new password
        (`POST /api/auth/password/reset` with `{ email, code, password }`).
        Only a keyed hash of the code is stored (HMAC-SHA256 with a
        server secret). Five wrong codes end that email's code and link.
        A wrong code, an expired one and an unknown email get the same
        answer.
    -   **Button:** opens `/reset-password#token=…`
        (`{ token, password }`). The token is 32 random bytes; only its
        SHA-256 hash is stored (`password_reset_tokens`). It sits in the
        fragment, so it never reaches a server log, and the page removes
        it from the address bar on arrival.
    -   Sending both a token and a code is refused.
-   The code and link work once and expire after 30 minutes; using one
    ends the other. Asking again makes earlier emails unusable. Each
    account gets at most one email a minute and five an hour (the page
    shows a 60-second wait before "send a new code"); the request is
    also rate limited per IP and email like sign-in.
-   Setting a new password (same rules as sign-up) signs the account out
    on every device and sends a "your password was changed" email. The
    user then signs in with the new password. A Google-only account can
    use the same flow to set its first password.
-   Emails are sent over SMTP (`SMTP_URL`, any provider), required in
    production. In development without `SMTP_URL`, the API writes the
    email, code and link included, to its log instead.
-   Every email shares one layout: the Renta wordmark, a white card with
    a heading, text, the code in a large spaced box and a button, then a
    footer saying who it was sent to and why. Each has a plain-text part
    and an inbox preview line.

**Password change rules (implemented in the MVP, AUTH-05):**

-   The Account tab of My profile asks for the current password, the new
    password and the new password again. The two new ones must match
    (checked in the app). A Google-only account sets its first password
    the same way, without a current one.
-   Step 1, `POST /api/auth/password/code` with
    `{ currentPassword, newPassword }`: the server checks that the current
    password is right and that the new one follows the sign-up rules and
    is different, then emails a 6-digit code ("482913 is your Renta code
    to change your password"), saying which browser and system asked.
    It answers `{ codeRequired: true, challengeId }`. Nothing changes yet.
-   Step 2, `POST /api/auth/password` with the same passwords plus
    `{ challengeId, code }`: the passwords are checked again, then the
    code. A right code changes the password; a missing, wrong or expired
    code changes nothing. The new password is never stored before the
    code is entered.
-   The code follows the sign-in code rules below (10 minutes, once, five
    wrong codes end it, keyed hash only, at most one email a minute and
    five an hour, `POST /api/auth/password/code/resend` with
    `{ challengeId }`). It is stored with the purpose `password_change`
    and works only for a password change by the same signed-in account;
    a sign-in code never changes a password.
-   With `SIGN_IN_CODES=off` (development only) step 1 answers
    `{ codeRequired: false, challengeId: null }` and step 2 needs no code.

**Sign-in code rules (implemented in the MVP, AUTH-08):**

-   A correct email and password from a browser Renta doesn't remember
    does not sign in yet. `POST /api/auth/login` answers **202** with
    `{ codeRequired: true, challengeId }` and emails a 6-digit code
    ("482913 is your Renta sign-in code"), saying which browser and
    system signed in. A remembered browser gets the session (200) as
    before. A wrong password answers 401 either way.
-   `POST /api/auth/login/verify` with `{ challengeId, code }` signs in
    and remembers the browser for 30 days through a second httpOnly,
    SameSite=Strict cookie (`renta_device`, path `/api/auth`). Only its
    SHA-256 hash is stored (`trusted_devices`). The 30 days count from
    the code, not from the last visit.
-   A code works once, for 10 minutes; five wrong codes end it. Only a
    keyed hash is stored (`sign_in_challenges`). A wrong code, an expired
    one and a made-up challenge get the same answer.
-   `POST /api/auth/login/resend` with `{ challengeId }` emails a new
    code; the old one stops working. At most one code email a minute and
    five an hour per account: signing in again within the minute, or
    after five emails, reuses the open code instead of sending another;
    resending too soon answers 429. The sign-in page waits 60 seconds
    before "send a new code".
-   Signing up remembers that browser. Google sign-in never asks for a
    code. One browser remembers one account; a remembered browser for a
    different account still gets a code.
-   Changing the password forgets every other remembered browser (the one
    making the change stays). Resetting it, deactivating the account, or
    an admin suspension forgets them all.
-   Old codes and remembered browsers are deleted one day after they
    expire or are forgotten.
-   Development only: `SIGN_IN_CODES=off` signs password sign-ins
    straight in, for seed and demo accounts with made-up emails. The API
    refuses to start with it in any other `NODE_ENV`.

### 5.2 Provider / shop management

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  SHOP-01                 An owner can create a   Must
                          provider/shop profile.  

  SHOP-02                 A provider profile      Must
                          identifies whether it   
                          represents an           
                          individual or a         
                          business.               

  SHOP-03                 An owner can add a shop Must
                          name, description,      
                          contact information,    
                          and profile image.      

  SHOP-04                 An owner can set the    Must
                          shop's address and map  
                          location.               

  SHOP-05                 An owner can update     Must
                          shop information.       

  SHOP-06                 An owner can set        Should
                          operating hours.        

  SHOP-07                 A provider can pause or Must
                          deactivate its public   
                          profile.                

  SHOP-08                 Renters can view public Must
                          shop profiles and their 
                          active listings.        

  SHOP-09                 The system can show a   Must
                          provider's location on  
                          a map.                  

  SHOP-10                 Multiple staff accounts Could
                          can manage one shop.    
  -----------------------------------------------------------------------

**MVP assumption:** One owner account manages one provider profile. The
data model should avoid preventing future support for multiple staff
members or multiple branches.

### 5.3 Item listing management

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  ITEM-01                 Owners can create an    Must
                          item listing.           

  ITEM-02                 Owners can upload       Must
                          multiple item photos.   

  ITEM-03                 Listings include item   Must
                          name, description,      
                          category, and rental    
                          rate.                   

  ITEM-04                 Owners can specify the  Must
                          rental-rate unit, such  
                          as hourly, daily, or    
                          weekly.                 

  ITEM-05                 Owners can specify a    Should
                          deposit or other        
                          offline conditions as   
                          informational terms, if 
                          applicable.             

  ITEM-06                 Owners can edit their   Must
                          listings.               

  ITEM-07                 Owners can deactivate   Must
                          or archive their        
                          listings.               

  ITEM-08                 Owners can set an       Must
                          item's availability.    

  ITEM-09                 Owners can view their   Must
                          own listings and        
                          listing status.         

  ITEM-10                 Renters can view active Must
                          public listings.        

  ITEM-11                 The system prevents     Must
                          inactive or unavailable 
                          listings from being     
                          requested for           
                          conflicting dates.      
  -----------------------------------------------------------------------

Each listing should contain, at minimum:

-   Item name
-   Description
-   Category
-   Photos
-   Rental rate
-   Rate unit (hour/day/week)
-   Provider/shop reference
-   Availability status
-   Rental conditions
-   Date created and last updated

### 5.4 Search, browse, and discovery

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  DISC-01                 Renters can browse      Must
                          active rental items.    

  DISC-02                 Renters can browse      Must
                          provider/shop profiles. 

  DISC-03                 Renters can search by   Must
                          item name or keyword.   

  DISC-04                 Renters can search for  Must
                          shops by name.          

  DISC-05                 Renters can filter      Must
                          items by category.      

  DISC-06                 Renters can filter by   Must
                          location or distance.   

  DISC-07                 Renters can filter by   Should
                          rental price range.     

  DISC-08                 Renters can sort        Should
                          results by relevance,   
                          distance, or price.     

  DISC-09                 Renters can open a map  Must
                          view of nearby          
                          providers.              

  DISC-10                 Renters can switch      Should
                          between list and map    
                          views.                  

  DISC-11                 Renters can view a      Must
                          shop's items from its   
                          profile.                

  DISC-12                 Search results clearly  Should
                          distinguish unavailable 
                          or inactive items.      
  -----------------------------------------------------------------------

### 5.5 Location services

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  LOC-01                  The system requests     Must
                          location permission     
                          when a                  
                          location-dependent      
                          feature is used.        

  LOC-02                  Renters can manually    Must
                          select a location if    
                          they decline GPS        
                          permission.             

  LOC-03                  The system stores       Must
                          provider coordinates    
                          for location-based      
                          discovery.              

  LOC-04                  The system can          Must
                          calculate approximate   
                          distance between a      
                          selected renter         
                          location and a          
                          provider.               

  LOC-05                  Renters can set a       Should
                          search radius.          

  LOC-06                  The system can display  Must
                          provider pins on a map. 

  LOC-07                  The system can search   Should
                          by city, municipality,  
                          or barangay where       
                          supported by the        
                          location data provider. 

  LOC-08                  The system does not     Must
                          expose a renter's       
                          precise live location   
                          to shop owners by       
                          default.                
  -----------------------------------------------------------------------

**Location behavior:** - Ask for location permission only when needed
and explain why. - Provide manual location selection as an
alternative. - Show an approximate shop distance in search results. -
Use the shop's published location as the public map pin. - Do not
continuously track users in the background for the MVP. - Do not reveal
a user's exact GPS coordinates to other users.

### 5.6 Rental requests

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  RENT-01                 A renter can submit a   Must
                          request for an active   
                          item.                   

  RENT-02                 A request includes      Must
                          preferred start and end 
                          dates/times.            

  RENT-03                 A renter can include a  Must
                          message or special      
                          request.                

  RENT-04                 An owner can view       Must
                          incoming requests.      

  RENT-05                 An owner can accept or  Must
                          reject a request.       

  RENT-06                 An owner can            Must
                          communicate with the    
                          renter before deciding. 

  RENT-07                 A renter can cancel a   Must
                          pending request.        

  RENT-08                 The system checks for   Must
                          overlapping confirmed   
                          rental periods.         

  RENT-09                 The system records      Must
                          request status changes  
                          and timestamps.         

  RENT-10                 Both parties can view   Must
                          the rental request      
                          details.                
  -----------------------------------------------------------------------

**Availability rule:** The system must prevent two confirmed rentals of
the same single-quantity item from overlapping. If owners later support
multiple units of the same item, inventory quantity must be considered.

**Request rules (implemented in the MVP):**

-   Statuses: `PENDING` → `ACCEPTED` or `REJECTED`; `PENDING` or
    `ACCEPTED` → `CANCELLED`. Rejected and cancelled requests are closed
    and kept as history.
-   Until agreements exist (5.8), an accepted request holds its dates:
    no other request for the same item may be created or accepted for an
    overlapping period, and no request may overlap the owner's blocked
    dates. Periods that only touch (one return at the next pickup) do not
    overlap.
-   Creating and accepting a request lock the item row inside a database
    transaction, so two overlapping requests can never both be accepted,
    even at the same moment. (An `EXCLUDE` constraint is not used because
    the schema contract cannot describe it.)
-   The pickup must be in the future and at most 365 days ahead; the
    return must be after the pickup; the message is optional, up to 500
    characters. Owners cannot request their own items, and a renter can
    have only one pending request per item.
-   The estimate shown is the item's current rate times started rate
    units. It is not a charge.
-   Each status change is recorded in `rental_request_events` with the
    acting account and time (RENT-09, business rule 16).

### 5.7 Messaging

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  MSG-01                  Renters can start a     Must
                          conversation with a     
                          provider from a shop or 
                          item page.              

  MSG-02                  Owners can view and     Must
                          respond to renter       
                          conversations.          

  MSG-03                  Messages are private to Must
                          their conversation      
                          participants.           

  MSG-04                  The system stores       Must
                          message history.        

  MSG-05                  Users can see message   Must
                          timestamps.             

  MSG-06                  Users can see unread    Should
                          message indicators.     

  MSG-07                  Users receive           Should
                          notifications for new   
                          messages.               

  MSG-08                  Users can report        Should
                          abusive or suspicious   
                          messages.               

  MSG-09                  The system can          Must
                          associate a             
                          conversation with an    
                          item or rental request. 
  -----------------------------------------------------------------------

Messaging should support text in the MVP. Image attachments, voice
calls, and video calls can be considered later.

**Messaging rules (implemented in the MVP):**

-   A conversation belongs to one renter and one shop (`renter_id`,
    `provider_id`), optionally about one item. There is at most one
    thread per renter, shop and item, and one shop-level thread without
    an item; a unique index in the database enforces it.
-   Renters start threads from a shop or item page. Either side can open
    the thread from a rental request; it is the item's thread, linked to
    that request (MSG-09). Owners cannot message their own shop.
-   Only the two participants can read or write a thread; anyone else
    gets "not found" (MSG-03). The owner sees the renter's name and
    photo, never their email or phone.
-   Messages are plain text, trimmed, 1–2,000 characters, stored with
    their time (MSG-04, MSG-05). History loads in pages of 30.
-   Unread counts come from each participant's `last_read_at` (MSG-06).
-   Each account can send up to 20 messages a minute
    (`MESSAGE_RATE_LIMIT`).
-   New messages arrive at once over live updates (see 5.10). Polling
    is the fallback: every 5 seconds in an open thread and 30 seconds
    elsewhere when live updates are off, once a minute while they are on.

### 5.8 Agreement confirmation

The platform records the details both parties have acknowledged. It does
not process payment and does not replace legal advice or a separately
signed contract where one is required.

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  AGR-01                  After a request is      Must
                          accepted, the parties   
                          can review the proposed 
                          rental details.         

  AGR-02                  The agreement record    Must
                          includes the item,      
                          rental period, rental   
                          rate, and agreed terms. 

  AGR-03                  The renter can          Must
                          acknowledge the         
                          agreement details.      

  AGR-04                  The owner can           Must
                          acknowledge the         
                          agreement details.      

  AGR-05                  The agreement is        Must
                          confirmed only after    
                          both parties            
                          acknowledge the same    
                          version of the details. 

  AGR-06                  If important details    Must
                          change, both parties    
                          must acknowledge the    
                          updated version.        

  AGR-07                  The system records who  Must
                          acknowledged the        
                          agreement and when.     

  AGR-08                  The system clearly      Must
                          states that payment and 
                          physical arrangements   
                          happen directly between 
                          the parties.            

  AGR-09                  Users can view the      Must
                          agreement record        
                          associated with a       
                          rental.                 
  -----------------------------------------------------------------------

**Suggested agreement fields:** - Rental request reference - Renter and
owner references - Item and provider references - Rental start and end
date/time - Agreed rental rate and rate unit - Agreed total estimate, if
applicable - Deposit or additional conditions, if applicable -
Pickup/meeting arrangement - Item condition notes - Return arrangement -
Terms acknowledged by both parties - Agreement version - Renter
acknowledgment timestamp - Owner acknowledgment timestamp

The system should preserve prior agreement versions when details are
changed. A confirmation should not silently overwrite an earlier
acknowledgment.

**Agreement rules (implemented in the MVP):**

-   When the owner accepts a request, version 1 is drafted from the
    request and the item: the requested period, the item's current rate
    and unit, the estimate, the deposit and the item's conditions. The
    rental record is created at the same time with status
    `AGREEMENT_PENDING`.
-   Either side can propose a new version with every field filled in as
    it should read. Each version records who proposed it
    (`proposed_by_id`; empty for the draft). Versions are only added,
    never changed, so earlier acknowledgments stay on record.
-   Agreeing names the version number. Only the latest version can be
    agreed to; agreeing to an older one is refused. Agreeing twice keeps
    the first time.
-   The agreement is confirmed (`AGREEMENT_CONFIRMED`) when both sides
    have agreed to the latest version. A new version moves it back to
    `AGREEMENT_PENDING` until both agree again.
-   The estimated total is the agreed rate times started rate units,
    calculated on the server. It is not a charge.
-   The agreed period is what holds the item: changing it frees the old
    dates and must not overlap another accepted rental or blocked dates.
-   Changes and agreement are possible until the item is handed over
    (5.9). Cancelling the request also cancels the rental record and
    makes the agreement read-only.

### 5.9 Rental tracking and handover

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  TRACK-01                The owner can record    Must
                          that the item has been  
                          handed over.            

  TRACK-02                The renter can          Should
                          acknowledge receipt of  
                          the item.               

  TRACK-03                The system tracks       Must
                          active rentals.         

  TRACK-04                The owner can record    Must
                          that the item has been  
                          returned.               

  TRACK-05                The renter can          Should
                          acknowledge the return. 

  TRACK-06                The system records      Must
                          completion timestamps.  

  TRACK-07                Both parties can view   Must
                          rental history.         

  TRACK-08                The system can flag     Should
                          overdue rentals based   
                          on the agreed return    
                          date.                   

  TRACK-09                Users can report a      Should
                          problem with a rental.  
  -----------------------------------------------------------------------

**Suggested rental statuses:**

1.  `PENDING` -- Waiting for owner response.
2.  `ACCEPTED` -- Owner accepted the request; details may still be
    discussed.
3.  `AGREEMENT_PENDING` -- Waiting for both parties to acknowledge the
    agreement.
4.  `AGREEMENT_CONFIRMED` -- Both parties acknowledged the same
    agreement version.
5.  `ITEM_RELEASED` -- Owner recorded the handover.
6.  `ONGOING` -- Rental is in progress.
7.  `RETURN_PENDING` -- Return is expected or awaiting confirmation.
8.  `COMPLETED` -- Return and completion have been recorded.
9.  `REJECTED` -- Owner rejected the request.
10. `CANCELLED` -- Request or rental was cancelled according to policy.
11. `OVERDUE` -- The agreed return time has passed and the rental
    remains open.

The implementation should define allowed transitions so users cannot
arbitrarily skip important steps. For example, a rental cannot become
`COMPLETED` before it has been released and returned.

**Tracking rules (implemented in the MVP):**

  From                                        Action (who)                  To
  ------------------------------------------- ----------------------------- ---------------------------
  `AGREEMENT_CONFIRMED`                       Record handover (owner)       `ITEM_RELEASED`
  `ITEM_RELEASED`                             I received it (renter)        `ONGOING`
  `ITEM_RELEASED`, `ONGOING`                  Agreed return time passes     `OVERDUE`
  `ITEM_RELEASED`, `ONGOING`, `OVERDUE`       I returned it (renter)        `RETURN_PENDING`
  `ITEM_RELEASED`, `ONGOING`, `OVERDUE`,      Record return (owner)         `COMPLETED`
  `RETURN_PENDING`

-   The owner's records drive the rental; the renter's confirmations are
    optional and never block the owner. A renter can also confirm the
    return after the owner recorded it. Every step stores its time
    (`released_at`, `received_at`, `return_ack_at`, `returned_at`,
    `completed_at`); each step can be taken by one side only, so the time
    also says who acted.
-   Handover needs a confirmed agreement. After handover the agreement can
    no longer change and the rental can no longer be cancelled.
-   Overdue is checked against the latest agreement's return time on every
    read and every 10 minutes. An overdue rental can still be received,
    returned and completed.
-   Completed and cancelled rentals are history for both sides.
-   Reporting a problem with a rental (TRACK-09) comes with reports (5.11).

### 5.10 Notifications

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  NOTIF-01                Notify owners of new    Must
                          rental requests.        

  NOTIF-02                Notify renters when an  Must
                          owner accepts or        
                          rejects a request.      

  NOTIF-03                Notify users of new     Should
                          messages.               

  NOTIF-04                Notify both parties     Must
                          when agreement          
                          acknowledgment is       
                          completed.              

  NOTIF-05                Notify users of rental  Should
                          status changes.         

  NOTIF-06                Notify users of         Should
                          upcoming or overdue     
                          returns.                

  NOTIF-07                Email the important     Should
                          notifications, with a   
                          setting to turn each    
                          kind off.               
  -----------------------------------------------------------------------

Notifications are delivered in the app, and the important ones by email
too (NOTIF-07). Push notifications can be added later.

**Notification rules (implemented in the MVP):**

  Event                                   Who is notified
  --------------------------------------- ---------------------------------
  New request                             Owner (NOTIF-01)
  Request accepted or rejected            Renter (NOTIF-02)
  Request cancelled                       The other side
  New agreement version proposed          The other side
  Agreement confirmed                     Both (NOTIF-04)
  Handover, receipt, return, completion   The other side (NOTIF-05)
  Return due within 24 hours              Both, once per rental (NOTIF-06)
  Rental overdue                          Both, once per rental (NOTIF-06)
  New message                             The recipient (NOTIF-03)

-   A notification is written in the same database transaction as the
    change it describes, and nobody is notified about their own action.
-   Messages: while the recipient has an unread notification for a
    thread, further messages in it add no new one.
-   Each notification links to the rental or conversation. Users see only
    their own; opening one marks it read, and all can be marked read at
    once. Lists load 20 at a time.
-   **Live updates:** while signed in, the app keeps `GET /api/events`
    open (server-sent events, with the access token in the
    `Authorization` header, never in the URL). It receives `notification`
    (reload notifications and requests) and `message` (reload that
    conversation and the inbox) hints that carry ids only, never content;
    the app reads the change through the normal API. Events are sent with
    PostgreSQL `NOTIFY` inside the transaction that makes the change, so
    they go out only when it commits and reach every API server. The
    stream sends `ready` first and `ping` every 25 seconds, and ends when
    the access token expires; the app then reconnects with a fresh one,
    so a suspended account stops getting events within 15 minutes.
    Network errors are retried, waiting up to 30 seconds. Polling stays as
    the fallback: the bell and lists refresh every 30 seconds without live
    updates, once a minute with them.
-   Due-soon reminders are checked every 30 minutes; times in the text are
    shown in Philippine time.

**Event email rules (implemented in the MVP, NOTIF-07):**

  Kind (setting)       Notifications emailed
  -------------------- ------------------------------------------------
  Rental requests      New request; accepted, rejected or cancelled
  Agreements           Agreement confirmed
  Return reminders     Return due within 24 hours; rental overdue
  Messages             New message, only if still unread 15 minutes
                       later, at most one email per conversation an hour

-   Other notifications (agreement versions, handover steps, reviews,
    moderation) stay in the app only.
-   Each kind has an on/off switch under Email notifications on the
    Profile page, all on by default (`user_profiles.email_requests`,
    `email_agreements`, `email_reminders`, `email_messages`;
    `PATCH /api/users/me/email-notifications`, returned as
    `emailNotifications` on the user). Sign-in codes and password emails
    always go out.
-   The notification row is the queue: it is written as
    `email_status = pending` in the same transaction as the change, so a
    rolled-back change sends nothing and a restart loses nothing. A job
    every minute sends pending emails, oldest first, 50 at a time, and
    marks each `sent`, or `skipped` when the kind is turned off, the
    account is not active, or a message was read (the notification, or
    the conversation) before the email went out. A failed send is tried
    three times, then marked `failed`. Each row is claimed before it is
    sent, so two runs never send the same email.
-   The email uses the shared layout: the notification title as subject
    and heading, its text, a button back to the page ("View request",
    "View agreement", "View rental", "Reply") and a line on how to turn
    these emails off.

### 5.11 Reviews and reports

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  REP-01                  A renter can review a   Should
                          provider after a        
                          completed rental.       

  REP-02                  Reviews can include a   Should
                          rating and written      
                          feedback.               

  REP-03                  Users can report a      Must
                          listing, provider, or   
                          account.                

  REP-04                  Admins can review       Must
                          submitted reports.      

  REP-05                  Admins can hide         Must
                          listings or suspend     
                          accounts according to   
                          platform policy.        

  REP-06                  The system prevents     Should
                          reviews from being      
                          submitted for rentals   
                          that were not           
                          completed.              
  -----------------------------------------------------------------------

**Review rules (implemented in the MVP):**

-   Only the renter of a completed rental can review the shop, once per
    rental (a unique index on `reviews.rental_id`), with a rating from 1
    to 5 and an optional comment of up to 1,000 characters. Reviews
    cannot be edited. Admins can hide a review (5.12); a hidden review
    leaves the shop page and its rating, and the author is not told.
-   Reviews are public on the shop page and show the author as first name
    and last initial ("Ana R."). The owner is notified.
-   A shop's rating is the average of its visible reviews to one decimal, shown on
    shop cards, the shop page and item pages only once it has a review
    (design.md 10.7).

**Report rules (implemented in the MVP):**

-   Signed-in users can report a listing (`item`), a shop (`provider`),
    a person (`user`), a message (`message`) or a rental (`rental`, by
    the rental request's id), with a reason (scam, misleading, unsafe,
    inappropriate, harassment, spam, item problem, other) and optional
    details of up to 1,000 characters.
-   Public listings and shops can be reported by anyone signed in.
    Messages only by the participant who received them; rentals only by
    their renter or owner; a person only by someone who has a
    conversation or rental request with them. Nobody can report
    themselves or their own shop.
-   One open report per reporter and target; the reported side is not
    told. Each account can send up to 10 reports an hour
    (`REPORT_RATE_LIMIT`). Users can see their own reports and their
    status. Admins review and act on reports in 5.12; when a report is
    resolved or dismissed the reporter is notified, without being told
    what was done.

### 5.12 Admin dashboard

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  ADMIN-01                Admins can view a       Must
                          summary of users,       
                          shops, listings, and    
                          rentals.                

  ADMIN-02                Admins can search and   Must
                          view user accounts.     

  ADMIN-03                Admins can manage       Must
                          provider/shop profiles. 

  ADMIN-04                Admins can review,      Must
                          hide, or remove         
                          inappropriate listings. 

  ADMIN-05                Admins can review user  Must
                          reports.                

  ADMIN-06                Admins can suspend or   Must
                          reactivate accounts.    

  ADMIN-07                Admins can view rental  Should
                          records for support and 
                          moderation purposes.    

  ADMIN-08                Important admin actions Must
                          are recorded in an      
                          audit log.              
  -----------------------------------------------------------------------

**Admin rules (implemented in the MVP):**

-   Admin account setup: there is no admin sign-up. Someone with database
    access makes an existing, active account an admin with
    `npm run admin:grant -- <email>` (and `--revoke` to undo). Admin
    routes answer 403 for everyone else; the web dashboard at `/admin`
    shows "page not found" to signed-in users who are not admins.
-   Nothing is deleted. Accounts and shops are suspended, listings and
    reviews hidden, and every step can be undone. Suspending or hiding
    needs a reason (3–500 characters); undoing takes an optional note.
-   Suspending an account signs it out at once (its sessions are revoked
    and every request is refused) and also suspends its active or paused
    shops. Reactivating the account does not reopen its shops; an admin
    reactivates each shop separately, and only once the owner's account
    is active. Admins cannot suspend themselves or another admin.
-   Suspending a shop hides it and its listings from renters; the owner
    is notified with the reason. Reactivating sets it back to active.
-   Hiding a listing hides it from renters and locks it for the owner,
    who is notified with the reason. Restoring makes it a draft, so
    nothing becomes public again until the owner publishes it.
-   Reports move from open to under review, then to resolved or
    dismissed. Closed reports cannot be reopened. The queue shows open
    work by default, newest first, with what was reported (admins may
    read a reported message, business rule 13), how many open reports
    the same target has, and the action it may need: hide the listing,
    suspend the shop, or suspend the person (for a message, its sender).
-   Rental records are visible to admins read-only, for support
    (ADMIN-07).
-   Every admin change writes an audit entry in the same transaction:
    the admin, the action, the target and the reason or note. Audit
    entries cannot be edited.
-   Suspending a shop cancels its open rental requests (pending, or
    accepted with the item not handed over yet); suspending an account
    cancels the requests it sent and those of its shops. Each
    cancellation shows "by Renta" in the request's history, is audited,
    and notifies the other side without giving the reason. Rentals with
    the item already handed over stay open so the return can still be
    recorded.
-   Admin tables are searched (every word must match), filtered by status
    and paged 25 at a time.

------------------------------------------------------------------------

## 6. Business Rules

1.  Only authenticated users can submit rental requests or send platform
    messages.
2.  Public shop and item browsing may be available without signing in.
3.  Only owners can create or manage their own provider profiles and
    listings.
4.  An item must be active and available before a renter can request it.
5.  An owner must respond to a request before it can proceed to
    agreement confirmation.
6.  A rental agreement is considered confirmed in the system only after
    both parties acknowledge the same agreement version.
7.  Any change to important agreement details requires renewed
    acknowledgment from both parties.
8.  The platform does not collect, hold, transfer, or refund rental
    payments.
9.  Payment amount and payment method are arranged directly between the
    renter and owner.
10. The platform's displayed rental total is an estimate based on the
    agreed rate and duration; additional charges must be disclosed and
    agreed directly.
11. The platform does not guarantee the condition, ownership, legality,
    safety, or availability of an item beyond the information and
    confirmations recorded in the system.
12. A single-quantity item cannot have overlapping confirmed rental
    periods.
13. Only the relevant renter and owner can access their private
    conversation and rental records, except where authorized admin
    access is necessary for moderation or support.
14. A completed rental should retain its historical record even if the
    item listing is later deactivated.
15. Users must not be able to edit another user's listings, messages,
    requests, or agreement acknowledgments.
16. All important status changes should be timestamped and attributable
    to the account that performed them.

------------------------------------------------------------------------

## 7. Key Screens and Pages

### 7.1 Public / renter-facing pages

-   Landing page
-   Register and login
-   Home / nearby discovery
-   Search results
-   Shop directory
-   Map discovery
-   Shop details
-   Item details
-   Category browsing
-   Messaging inbox
-   Conversation view
-   Rental request form
-   My rental requests
-   Rental details and status timeline
-   Agreement review and acknowledgment
-   User profile
-   Notifications
-   Rental history
-   Reviews and reports

### 7.2 Owner-facing pages

-   Owner dashboard
-   Provider/shop profile setup
-   Edit shop profile
-   Item listing management
-   Create/edit item listing
-   Item availability management
-   Incoming rental requests
-   Request details
-   Messaging inbox
-   Agreement review
-   Active rentals
-   Return and completion management
-   Rental history
-   Owner profile and settings

### 7.3 Admin-facing pages

-   Admin dashboard
-   User management
-   Provider/shop management
-   Item listing moderation
-   Rental records
-   Reports and moderation queue
-   Categories management
-   Audit logs
-   Platform settings

------------------------------------------------------------------------

## 8. Data Model Overview

The following entities are a starting point for database design. Exact
columns, indexes, constraints, and relationships should be finalized
during technical design.

### 8.1 Core entities

  -----------------------------------------------------------------------
  Entity                              Purpose
  ----------------------------------- -----------------------------------
  `users`                             Authentication identity and account
                                      status

  `user_profiles`                     Public and personal profile details

  `provider_profiles`                 Individual owner or rental business
                                      profile

  `provider_locations`                Provider address and geographic
                                      coordinates

  `categories`                        Item categories

  `items`                             Rental item listings

  `item_images`                       Photos associated with listings

  `item_availability`                 Availability periods or blocked
                                      dates

  `rental_requests`                   Renter requests for items

  `rental_request_events`             Every status a request reached,
                                      when, and which account changed it

  `rental_agreements`                 Versioned agreement details and
                                      acknowledgment state

  `rentals`                           Confirmed rental and lifecycle
                                      tracking

  `conversations`                     Private conversations between a
                                      renter and a shop, optionally about
                                      an item or rental request

  `conversation_participants`         Users participating in a
                                      conversation

  `messages`                          Individual messages

  `notifications`                     In-app notification records

  `reviews`                           Reviews associated with completed
                                      rentals

  `reports`                           User-submitted reports

  `admin_audit_logs`                  Important administrative actions
  -----------------------------------------------------------------------

### 8.2 Important relationships

-   One user can own one or more provider profiles, depending on the
    final business rule.
-   One provider profile can have many items.
-   One category can contain many items.
-   One item can have many images.
-   One item can have many rental requests over time.
-   One rental request can have agreement versions.
-   One accepted request can produce a rental record.
-   One rental can have a lifecycle of handover, ongoing use, return,
    and completion.
-   A conversation can be associated with an item or rental request.
-   A conversation has multiple participants and messages.
-   A completed rental may have a review.
-   A user can submit multiple reports.

### 8.3 Data integrity requirements

-   Use foreign keys for relationships.
-   Use database constraints for required fields and valid values.
-   Store money using an appropriate fixed-precision decimal type, not
    floating-point.
-   Store timestamps consistently, preferably in UTC, and display them
    in the user's local timezone.
-   Store coordinates using a geographic data type if PostGIS is
    adopted.
-   Preserve completed rental and agreement history.
-   Use transactions for operations that create or update related rental
    records.
-   Prevent overlapping confirmed reservations for single-quantity items
    through reliable server-side and database-level checks.

------------------------------------------------------------------------

## 9. Non-Functional Requirements

### 9.1 Security

-   Hash passwords using a secure password-hashing algorithm.
-   Use authenticated and authorized API endpoints for private data.
-   Enforce role and resource ownership checks on the backend.
-   Validate and sanitize user input.
-   Validate uploaded file types and sizes. *Implemented:* JPEG, PNG or
    WebP (checked by their bytes) up to 5 MB. Every photo is then saved
    again as WebP, turned the right way up, which drops all metadata, so
    the GPS position and camera details phones store in photos are never
    published. A file that can't be decoded is refused.
-   Store uploaded photos where they last. *Implemented:* with the three
    `CLOUDINARY_*` keys set (production) photos go to Cloudinary under
    `renta/avatars`, `renta/shops` and `renta/items`, through its signed
    upload API; otherwise they stay on local disk under `UPLOAD_DIR`,
    served at `/uploads`. Each file gets a new random name and is never
    overwritten; only Renta's own files are ever deleted, and a failed
    delete never fails the change that replaced the photo. If Cloudinary
    can't be reached, an upload answers 503 "Photos can't be saved right
    now. Try again in a minute."
-   Use secure transport (HTTPS) in production.
-   Apply rate limiting to authentication, messaging, and other
    abuse-prone endpoints.
    *Implemented:* sign-in, sign-up, token refresh and password reset
    (5 a minute per IP and email; refresh 30); per account: messages
    (20 a minute), reports (10 an hour), rental requests (20 an hour),
    new listings (30 an hour), photo uploads (60 an hour on each upload
    route), reviews (10 an hour) and new conversations (30 an hour).
    Every route also shares one limit of 300 requests a minute per
    account, or per IP when signed out; the health check is exempt.
    Going over answers 429 "Too many requests. Wait a little and try
    again." Each limit can be changed in `.env`. Counts are kept in the
    server's memory, so they reset on restart and are per server.
-   Protect private messages and rental records from unauthorized
    access.
-   Keep secrets and API keys out of source control.
-   Record important security and administrative events.

### 9.2 Performance

-   Paginate item, shop, message, and rental-history results.
-   Optimize image sizes and use thumbnails for listing cards.
    *Implemented:* listing photos are stored at most 1600 px on their
    longer side with a 480 px thumbnail (`item_images.thumbnail_url`);
    item photos in the API carry both `url` and `thumbnailUrl`, and cards
    (`coverUrl`) use the thumbnail. Logos and profile photos are stored
    at most 512 px. `npm run photos:thumbnails` catches up photos uploaded
    before this.
-   Uploaded photos get a new random file name and are never rewritten,
    so they are served with `Cache-Control: public, max-age=31536000,
    immutable`.
-   Add database indexes for common search and filtering fields.
-   Use geographic indexes for nearby-location queries when PostGIS is
    used.
-   Avoid loading all listings or messages in a single request.
    *Implemented for search:* listing and shop search are one SQL query
    each. Filters, the haversine distance from the shop's pin, the
    relevance score (a word in the item name 3, category 2, shop name 1,
    description 1; every word must appear), sorting, the total and the
    page all happen in PostgreSQL, so only the page is loaded. Search
    words are matched as plain text. PostGIS is not used yet; it can
    replace the distance formula without changing the API.
-   Keep map and search results responsive under expected MVP usage.

### 9.3 Reliability

-   Handle unavailable map or geocoding services gracefully.
-   Allow manual location selection if GPS or map services fail.
-   Prevent duplicate rental requests caused by repeated submissions.
-   Use reliable server-side checks for availability and status
    transitions.
-   Back up production data and define a recovery process.
-   Log unexpected errors without exposing sensitive information.

### 9.4 Privacy

-   Request location permission only when necessary.
-   Explain how location is used.
-   Do not expose precise renter GPS coordinates to providers by
    default.
-   Restrict conversations and rental records to authorized
    participants.
-   Define data retention and account deletion rules.
-   Do not expose private contact information unless the user has chosen
    to share it.

### 9.5 Accessibility and usability

-   Use clear labels and understandable rental statuses.
-   Provide useful empty states and validation messages.
-   Support mobile and desktop layouts.
-   Ensure important actions are usable on smaller screens.
-   Provide alternatives to map-based discovery for users who prefer a
    list.

------------------------------------------------------------------------

## 10. Suggested Technical Architecture

The following is a suggested implementation, not a mandatory technology
requirement.

  -----------------------------------------------------------------------
  Layer                               Suggested technology
  ----------------------------------- -----------------------------------
  Web frontend                        React (Vite, TypeScript)

  Backend API                         NestJS

  Database                            PostgreSQL

  ORM                                 Prisma

  Geographic queries                  PostGIS

  Real-time messaging                 Server-sent events + PostgreSQL NOTIFY

  Authentication                      JWT with secure refresh-token
                                      handling

  Image storage                       Cloudinary in production; local
                                      disk (UPLOAD_DIR) in development

  Maps                                MapTiler (OpenStreetMap-based
                                      tiles and geocoding) rendered with
                                      MapLibre GL JS

  Deployment                          Render: one Docker web service
                                      (API serving the web app), from
                                      render.yaml; PostgreSQL on Neon
                                      (direct connection); migrations
                                      run at start-up
  -----------------------------------------------------------------------

### 10.1 Backend module structure

``` text
src/
├── auth/
├── users/
├── profiles/
├── providers/
├── locations/
├── categories/
├── items/
├── availability/
├── rentals/
├── agreements/
├── conversations/
├── messages/
├── notifications/
├── reviews/
├── reports/
├── admin/
└── common/
```

### 10.2 Architecture guidelines

-   Keep business rules in backend services rather than relying on
    frontend validation.
-   Use DTOs and validation for API requests.
-   Apply authorization checks to every private resource.
-   Keep rental status transitions in a controlled service.
-   Use database transactions for agreement confirmation and rental
    creation.
-   Use real-time events for new messages and relevant status updates.
-   Store images in external storage and save their URLs and metadata in
    PostgreSQL.
-   Keep map-provider API keys restricted and configure them separately
    for frontend and backend use where applicable.
-   Serve the web app and the API from one origin in production.
    *Implemented:* with `WEB_DIR` set to the frontend build, the API
    serves it: files under `/assets` (hashed names) are cached for a
    year, every other page request that isn't under `/api` or
    `/uploads` gets `index.html` (no-cache), so app links open directly.
    The site then calls the API at `/api`, and the SameSite=Strict
    session cookies keep working (on Render, two services would be two
    different sites). Its Content-Security-Policy allows only this
    origin plus MapTiler, https images (Cloudinary photos, Google
    profile pictures), MapLibre's blob: worker and Google sign-in.
    `FRONTEND_ORIGIN` (CORS and email links) falls back to Render's
    `RENDER_EXTERNAL_URL`. Without `WEB_DIR` the API serves only the
    API, as in development.

------------------------------------------------------------------------

## 11. MVP Scope and Development Phases

### Phase 1: Foundation

-   Project setup
-   Database setup
-   Authentication
-   User profiles
-   Role-based authorization
-   Admin account setup

### Phase 2: Provider and item management

-   Provider/shop profile creation
-   Provider location setup
-   Category management
-   Item listing CRUD
-   Image uploads
-   Item availability management

### Phase 3: Marketplace discovery

-   Browse items
-   Browse shops
-   Search by item and shop name
-   Category and price filters
-   Location permission and manual location selection
-   Nearby shop search
-   Map and list discovery

### Phase 4: Rental coordination

-   Rental request creation
-   Owner accept/reject workflow
-   Rental request history
-   Availability conflict checks
-   Private conversations
-   Real-time messaging
-   Notifications

### Phase 5: Agreements and rental tracking

-   Agreement details
-   Two-party acknowledgment
-   Agreement version history
-   Handover tracking
-   Ongoing rental tracking
-   Return and completion workflow
-   Rental history

### Phase 6: Administration and release readiness

-   Admin dashboard
-   User and provider management
-   Listing moderation
-   Report management
-   Audit logs
-   Security testing
-   Integration testing
-   Deployment and production monitoring

------------------------------------------------------------------------

## 12. MVP Acceptance Criteria

The MVP can be considered ready for initial release when the following
scenarios work:

### Account and provider setup

-   A user can register, log in, and update their profile.
-   An owner can create and update a provider profile.
-   An owner can publish, edit, and deactivate an item listing.

### Discovery

-   A renter can browse active listings.
-   A renter can search for an item by keyword.
-   A renter can search for a shop by name.
-   A renter can filter listings by category.
-   A renter can discover providers near a GPS or manually selected
    location.
-   A renter can view a provider's location and item listings.

### Rental request and communication

-   A renter can submit a request with preferred dates.
-   An owner can accept or reject the request.
-   The backend prevents conflicting confirmed rentals for a
    single-quantity item.
-   Both parties can exchange private messages.
-   Users receive relevant request and message notifications.

### Agreement and tracking

-   Both parties can review the same rental details.
-   Both parties must acknowledge the same agreement version.
-   Changes to important agreement details require renewed
    acknowledgment.
-   The owner can record item handover.
-   The system can track the rental as ongoing.
-   The return and completion can be recorded.
-   Both parties can view the rental history.

### Administration

-   Admins can manage users and provider profiles.
-   Admins can moderate listings and review reports.
-   Important administrative actions are logged.

### Payment boundary

-   No payment gateway or wallet is required.
-   The platform does not claim that an offline payment has been
    verified.
-   The interface clearly explains that payment and physical
    arrangements are handled directly by the renter and owner.

------------------------------------------------------------------------

## 13. Success Metrics

Initial metrics should measure marketplace activity and successful
coordination, not payment volume.

-   Number of registered renters.
-   Number of active providers/shops.
-   Number of active item listings.
-   Percentage of listings with complete photos, rates, and locations.
-   Number of item and shop searches.
-   Number of rental requests submitted.
-   Request acceptance rate.
-   Percentage of accepted requests that reach agreement confirmation.
-   Percentage of confirmed agreements that reach item handover.
-   Percentage of rentals marked completed.
-   Average owner response time.
-   Number of reported listings or accounts.
-   User retention and repeat rental activity.

Metrics should be interpreted carefully: a completed rental is a status
recorded by the parties, not independent verification that an offline
payment occurred.

------------------------------------------------------------------------

## 14. Risks and Mitigations

  -----------------------------------------------------------------------
  Risk                                Mitigation
  ----------------------------------- -----------------------------------
  Fake shops or misleading listings   Reporting, moderation, account
                                      controls, and optional provider
                                      verification

  Incorrect item availability         Owner-managed availability and
                                      server-side conflict checks

  Users fail to meet after confirming Clear cancellation flow and status
                                      tracking

  Disagreement about item condition   Encourage both parties to record
                                      condition notes and photos at
                                      handover and return

  Offline payment disputes            Clearly disclose that payment is
                                      outside the platform and is not
                                      verified by the system

  Location permission is denied       Manual location search and
                                      list-based browsing

  Map provider outage or API limits   Graceful fallback to address and
                                      list-based discovery

  Harassment or spam in messages      Reporting, blocking, rate limiting,
                                      and moderation tools

  False agreement claims              Versioned acknowledgments with user
                                      identity and timestamps

  Privacy exposure                    Resource-level authorization and
                                      minimal location sharing
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 15. Open Product Decisions

The following decisions should be confirmed before finalizing the
database schema and detailed UI:

1.  **Provider model:** Will both individual owners and registered
    rental businesses be allowed, or only shops?
2.  **Shop ownership:** Can one account manage multiple shops? Can a
    shop have multiple staff accounts?
3.  **Geographic coverage:** Will the first release target one
    city/municipality, a province, or the entire Philippines?
4.  **Location provider:** *Decided:* MapTiler (OpenStreetMap-based) with
    MapLibre GL JS. The web app falls back to a built-in illustrated map
    when no key is configured or the map cannot load.
5.  **Rental pricing:** Which rate units are required: hourly, daily,
    weekly, or monthly?
6.  **Deposits:** Should owners be able to specify refundable deposits
    as offline terms?
7.  **Availability:** Will an item represent one physical unit, or can a
    listing represent multiple identical units? *Decided for the MVP:*
    one listing is one physical unit.
8.  **Contact details:** Should users communicate only through in-app
    messaging, or may owners choose to share phone numbers?
9.  **Verification:** Will provider identity or business documents be
    required before publishing listings?
10. **Cancellation policy:** Who can cancel after an owner accepts or
    both parties confirm an agreement? *Decided for requests:* the
    renter can cancel a pending or accepted request; the owner rejects a
    pending request and can cancel an accepted one. *Decided for
    agreements:* either side can still cancel after the agreement is
    confirmed, until the item is handed over; after handover the rental
    can no longer be cancelled.
11. **Handover confirmation:** Must both renter and owner confirm
    release and return, or is one party's confirmation sufficient? *Decided
    for the MVP:* the owner's confirmation is sufficient; the renter can
    confirm receipt and return, which is recorded but optional.
12. **Platform responsibility:** What support or dispute-reporting
    process will be offered when an offline rental arrangement goes
    wrong?

------------------------------------------------------------------------

## 16. Product Summary

The Location-Based Rental Marketplace is a platform for discovering
nearby rental providers and items, communicating directly with owners,
submitting rental requests, acknowledging rental arrangements, and
tracking item handovers and returns.

Its core value is not online payment. Its value is making local rental
discovery and coordination easier, more organized, and more traceable.

**The platform connects. The owner and renter arrange payment and meet.
The system records the rental journey.**
