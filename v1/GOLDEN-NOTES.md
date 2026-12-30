# Notes on the goldens

## 2026-08-11 — the "pre-existing 10"

Before the wire-field-name refresh, this suite failed 10 mismatches against
its own pinned `@voxgig/apidef` 6.3.6. They were unexplained, so they were
investigated rather than absorbed silently.

**Both groups turned out to be golden staleness, and in both the current
behaviour is better than what the goldens asserted.** No apidef defect was
found.

### 1. cloudsmith — 8 mismatches: `gon2` … `gon9`, `p2n2`

The goldens declared **140 entities**; apidef generates **131**. The nine
missing ones are numbered duplicates — `gon2`, `gon3`, … `gon9`, plus
`p2n2`. The base `gon` entity survives.

These are the entity-dedup heuristics doing their job. Nothing wants an SDK
exposing `gon7()`. The goldens predate that improvement and were never
refreshed.

### 2. github — 2 mismatches: the `key` entity's response transform

The goldens asserted:

```
res: `body.key`
```

apidef generates `res: body`, and apidef is right. The endpoints behind the
`key` entity return `actions-public-key` and friends:

| schema | properties |
|---|---|
| `actions-public-key` | key_id, key, id, url, title, created_at |
| `codespaces-public-key` | key_id, key, id, url, title, created_at |
| `dependabot-public-key` | key_id, key |

Unwrapping to `body.key` throws away **five of the six fields** — including
`key_id`, which is `required` and which a caller needs in order to encrypt a
secret against that key. The old golden preserved a genuinely harmful
over-eager unwrap that was fixed in apidef at some point before 6.3.6.

This is also why the envelope rule is written the way it is
(`utility.ts envelopeProp`): a body of scalar siblings is a structure in its
own right, never an envelope. `{key_id, key}` has no structured member, so
there is nothing to unwrap to.

## 2026-09-11 — the 469

The suite was failing **469 mismatches** across 13 of the 16 specs, in both
its groups. That is not the "pre-existing 10" grown a little: the goldens had
not been refreshed while apidef gained several documented features, and every
one of them changes model output. Measured against a stashed apidef, the
count was identical before and after the change being validated that day, so
none of it was attributable to the work in flight.

All 470 goldens (guide and model) were refreshed together. The drift sorts
into a handful of classes, each an apidef feature the goldens predate:

| lines | key | what added it |
|---|---|---|
| 2005 | `format` | spec facts carried through on a field |
| 533 | `readOnly` | the same feature |
| 285 / 188 | `lit` / `var` | path `segments` (ADR-003) |
| 269 / 268 | `name` / `orig` | wire field names, and param renames |
| 187 / 140 / 140 | `type` / `reqd` / `kind` | arg shape |
| 57 | `rename` `param` | camelCase to snake_case param renames |
| 56 / 71 | `transform` / `$action` | response transforms, folded actions |

Two smaller changes in the same refresh came from apidef's composite-identity
work: an entity's id descriptor is now emitted only when the entity actually
has one (petstore's `store` correctly loses an `id` it has no route for), and
a handful of compound keys were corrected — `gist` is keyed by `gist_id`
rather than `gist_id/sha`, since the second addresses a REVISION.

Refreshing this many at once is only defensible because the classes are
enumerable and each is a feature rather than a regression. The suite now
passes 3/3 and does so repeatably, which is the state a golden suite has to
be in to be worth anything: a suite that always fails teaches its readers to
ignore it, and that is how 10 stale goldens became 469.

## 2026-09-29 — apidef 8.18.0 and go/v0.14.0

The pins move from 8.17.0 to 8.18.0 and from go/v0.13.0 to go/v0.14.0. On
8.18.0, 425 goldens differed, in four classes. Pinning 8.17.2 separated the
first class from the rest.

1. **The goldens predate 8.17.1 and 8.17.2.** On 8.17.2 alone, 15 goldens in
   github and gitlab differ, 168 hunks, most of them added `rename: param`
   lines for GitHub's `{enterprise}` routes, such as `enterprise` to
   `enterprise_id`. That is the maintainer's release drift, not this change.
2. **`or` holds a parameter's own name** (voxgig/apidef#100): 1,907 hunks,
   each an `or:` value. petstore's `pet_id` becomes `petId`, and the GraphQL
   arguments in linear, github-graphql and shopifystorefront keep their
   spelling. apidef had written the snakified, depluralized form, which
   `docs/reference/model.md` never promised, and a generated SDK sent it on
   the wire.
3. **A record's one nested object is read whole** (the same PR): 150
   `transform: res: body.<nested>` lines leave the github, gitlab, shortcut,
   statuspage and cloudsmith guides, and the entities built from those
   operations lose the nested object's fields. A GitHub milestone load had
   returned its creator.
4. **A count beside a page's records** (the same PR) changes nothing here.

The TypeScript suite passes 5/5 on the refreshed goldens. In the Go harness
every guide matches, and the gitlab model skip drops from 231 differing
goldens to 230, because one more gitlab entity now matches its golden.

## 2026-09-29 — apidef 8.19.0 and go/v0.15.0

The pins move from 8.18.0 to 8.19.0 and from go/v0.14.0 to go/v0.15.0. On
8.19.0, 64 goldens differ, 244 hunks, in three classes, each from
voxgig/apidef#102. The three account for every hunk.

1. **A page's own metadata** is not a second candidate beside the page's
   records. 5 codatplatform lists read `body.results` and 29 learnworlds
   lists read `body.data`, where they had read the whole page, and the
   entities built from those operations lose the page's fields: Codat's
   company no longer carries `links`, `pageNumber`, `pageSize` and
   `totalResults`.
2. **A property named after the entity** unwraps a response only when the
   response is not the entity's own component, and wraps a request only when
   it is structured and the whole body. Five transforms leave the github
   guide: the commit load and the merge create read the commit rather than
   its inner git data, two marketplace account loads read the account rather
   than its `marketplace_purchase`, and the SSH key create sends its body
   rather than nesting it under `key`.
3. **A path placeholder no parameter declares** becomes a required string
   argument. The taxonomy kingdom load gains `id`, for the `{kingdom_id}`
   that its dangling parameter reference had left without one.

The TypeScript suite passes 5/5 on the refreshed goldens. The Go harness on
go/v0.15.0 matches every guide, and its model skips are unchanged.

## 2026-09-29 — apidef 8.20.0 and go/v0.16.0

The pins move from 8.19.0 to 8.20.0 and from go/v0.15.0 to go/v0.16.0. On
8.20.0, 96 goldens differ, 308 hunks, in github (40 files), gitlab (34),
learnworlds (14) and cloudsmith (8). All come from one change in
voxgig/apidef#104: a list now joins the entity that owns its item route
wherever the collection sits, with a version prefix or a trailing slash, where
before it joined only when the collection was a single segment. The four
transforms that change move with their routes.

1. **A list joins the owner of its item route.** github's app hook
   deliveries, app installations, gitignore templates, blocks, follows and
   repository invitations; gitlab's applications, keys, npm dist-tags,
   runners and snippets; learnworlds' community posts and spaces; and
   cloudsmith's user tokens each move onto the entity of their `/{id}` route.
   Entities named after a list wrapper or a path fall away: github from 268
   to 265, gitlab from 276 to 274, cloudsmith from 75 to 74.
2. **A list also joins the owner of a deeper route when its item route is
   missing.** github's marketplace listing plans, and the stubbed plans, join
   `marketplace_purchase`, the owner of `/marketplace_listing/plans/{plan_id}/accounts`,
   which lists purchases rather than plans. That is voxgig/apidef#106. The
   starred repositories join `activity` through `/user/starred/{owner}/{repo}`,
   whose two parameters name one repository, which is right.

The TypeScript suite passes 5/5 on the refreshed goldens. In the Go harness
on go/v0.16.0 every guide matches, and one more cloudsmith and one more
github entity now match their goldens, so those skips drop from 58 to 57 and
from 239 to 238.

## 2026-09-29 — apidef 8.21.0 and go/v0.17.0

The pins move from 8.20.0 to 8.21.0 and from go/v0.16.0 to go/v0.17.0. On
8.21.0, 56 goldens change, in github (22 files), contentful (22),
learnworlds (10) and cloudsmith (2). They come from voxgig/apidef#107 and
voxgig/apidef#109.

1. **A list joins a route beneath its item only on the record** (#109, which
   fixes voxgig/apidef#106). github's marketplace listing plans and stubbed
   plans return to `marketplace_listing_plan` from `marketplace_purchase`,
   whose accounts route lists purchases. github's and contentful's
   `/organizations` return to `organization` from `dependabot` and
   `app_definition`, the owners of routes beneath an organization. Where a
   tag names an item's delete and the record names its read, the list now
   joins the read: github's installations join `installation` rather than
   `app`, and learnworlds' spaces join `community_space` rather than
   `community`. github rises from 265 to 267 entities and contentful from 36
   to 37.
2. **A page reads its one list of records past what else it holds** (#107,
   which fixes voxgig/apidef#105). learnworlds' coupon usage list reads
   `body.payments`.
3. **An answer only a 202 gives is read** (#107). cloudsmith's file create
   gains the upload ticket its 202 returns, and github's activity gains the
   `message` its mark-as-read returns.

The TypeScript suite passes 5/5 on the refreshed goldens. In the Go harness
on go/v0.17.0 every guide matches. cloudsmith's `file` now matches its golden,
since its fields block is no longer empty, so that skip drops from 57 to 56.
contentful's `organization`, `app_definition` and `app_upload`, and github's
`billing_usage_report` and `dependabot_repository_access_detail`, now
differ under the known gaps: the entities beneath `/organizations` gain
`organization` as an ancestor, which the port does not emit, and the new
`organization` has an empty fields block. Those skips rise from 31 to 34
and from 238 to 240.

Two of the findings on the 8.20.0 refresh stay open as voxgig/apidef#110:
github's repository invitations still join `repo`, and gitlab's runner
registration still joins the runner detail entity. voxgig/apidef#133 closes
both in 8.23.0, recorded under 2026-10-02 below.

## 2026-09-29 — apidef 8.22.0 and go/v0.18.0

The pins move from 8.21.0 to 8.22.0 and from go/v0.17.0 to go/v0.18.0, and
no golden changes. voxgig/apidef#114, which fixes voxgig/apidef#112, reads a
response composed with allOf by the entity's name through its parts. Neon's
writes answer that way, with the record beside its operations, and no
definition in this corpus does. The TypeScript suite passes 5/5 unchanged,
and the Go harness on go/v0.18.0 passes with every skip count as before.

## 2026-09-30 — apidef 8.22.1 and go/v0.18.1

The pins move from 8.22.0 to 8.22.1 and from go/v0.18.0 to go/v0.18.1, and
no golden changes. voxgig/apidef#117, which fixes voxgig/apidef#115, moves
both ports to @tabnas/yaml 0.5.15. Until then the Go harness parsed with
v0.5.12 and this lockfile resolved 0.5.13. Neither parser fix reaches this
corpus: no definition here holds a number followed by `#` (tabnas/yaml#95),
and every definition here parsed before 0.5.15, so none holds a number
followed by a bracket (tabnas/yaml#99). The TypeScript suite passes 5/5
unchanged, and the Go harness on go/v0.18.1 passes with every skip count as
before.

## 2026-10-02 — apidef 8.23.0 and go/v0.19.0

The pins move from 8.22.1 to 8.23.0 and from go/v0.18.1 to go/v0.19.0. The
release carries seven merges, voxgig/apidef#130 to #136. 775 of the 840
OpenAPI entity goldens change, one entity is added, and the base and final
guides of cloudsmith, github and gitlab change. No GraphQL golden changes.

Each change was traced to its merge by generating the 15 OpenAPI cases at
every merge between the two releases. 8.22.1 reproduces the old goldens and
8.23.0 the new ones, file for file, and every difference between two
neighbouring merges falls into one of the classes below.

1. **The credential a client sends** (#130) changes nothing here, since the
   corpus records no `api-info`.
2. **A REST point is selected by its path parameters and required
   arguments** (#131). `q.exist` drops the optional arguments of 987
   points, and 141 points lose `q` altogether, since nothing is left to
   select them. Points sort by selector, so 479 points re-sort within their
   operation, and the fields of cloudsmith's `package`, github's `action`
   and `repo`, and shortcut's `story` follow, since an entity's fields are
   read from its points in order. 633 of 1,707 operations change, in 463
   entity goldens.
3. **A path parameter keeps one name across an entity's operations**
   (#132). 175 points in cloudsmith, github and gitlab rename a parameter,
   which changes 85 operations on 47 entities, and 152 `rename: param`
   lines leave the three base guides. A parameter keeps its own name where
   the deeper routes had called it an id: cloudsmith's `member` had been
   `member_id`, gitlab's conan `package_name` had been `conan_id`, and
   github's `environment_name` had been `environment_id`. github's
   `enterprise-team` becomes `enterprise_team` rather than `team_id`. apidef
   reads no type from a Swagger 2 parameter, which declares it beside its
   name rather than in a schema, and infers `$STRING` from an `_id` name
   alone, so the 79 such path parameters that lose an `_id` name go from
   `$STRING` to `$ANY`, 6 in cloudsmith and 73 in gitlab. The new names
   re-sort 31 points, and github's `repo` fields follow again.
4. **A route joins the entity of the records it answers with** (#133),
   which closes the two voxgig/apidef#110 findings recorded on 8.21.0.
   github's `/user/repository_invitations` list, `PATCH` and `DELETE` move
   from `repo` to `repository_invitation`, whose item key `invitation_id`
   becomes `id`, and `repo` loses the invitation fields. gitlab's
   `POST /api/v4/runners` stays on
   `api_entities_ci_runner_registration_detail`, and `GET /api/v4/keys`
   leaves `api_entities_ssh_key_with_user` for a new
   `api_entities_user_with_admin`, so gitlab rises from 274 to 275
   entities.
5. **A request body that is not JSON alone** (#134): 19 points on 13
   entities gain `rb`. They are contentful's `upload`; github's `markdown`
   and `release_asset`; gitlab's `api_entities_appearance`,
   `api_entities_bulk_import`, `api_entities_metric_image`,
   `api_entities_project_import_status`,
   `api_entities_relation_import_tracker`, `group_import` and
   `terraform_registry`; petstore's `pet`; shortcut's `uploaded_file`; and
   statuspage's `component`.
6. **The media types a success response declares** (#135): 2,393 of the
   3,240 points gain `rs`, on 709 of the 841 entities. No pokeapi point
   has one, as its operations answer `default` only. Read against the
   definitions, the points carrying `rs` are exactly those whose operation
   declares a `2XX` body, and the points carrying `rb` exactly those whose
   request body is not JSON alone.
7. **Request paths** (#136) change nothing here.

The TypeScript suite passes 5/5 on the refreshed goldens. The Go harness on
go/v0.19.0 passes with every skip count unchanged, and the same 613 goldens
differ under the known gaps as on 8.22.1 and go/v0.18.1. The Go port writes
the new gitlab entity exactly, and every guide matches.

## 2026-10-05 — apidef 8.24.0 and go/v0.20.0

The pins move from 8.23.0 to 8.24.0 and from go/v0.19.0 to go/v0.20.0. The
release carries eighteen merges, voxgig/apidef#138 to #166. 348 of the 841
OpenAPI entity goldens change: 246 in gitlab, 65 in cloudsmith, 13 in
dingconnect, 12 in statuspage, 4 each in github and petstore, 3 in taxonomy
and 1 in codatplatform. No entity is added or removed, no guide changes, and
no GraphQL golden changes.

Each change was traced to its merge by generating the corpus at every merge
between the two releases, with both ports, from an apidef checkout at that
merge. 8.23.0 reproduces the old goldens and 8.24.0 the new ones, file for
file, and every difference between two neighbouring merges falls into one of
the classes below. Six merges move goldens. 149 goldens change at #145
alone, 141 at #145 and #151, 38 at #151 alone, and the rest at one merge
each.

1. **A property written as an allOf of one scalar takes that scalar's type**
   (#138). taxonomy's `parentId` on `domain`, `kingdom` and `phylum` goes
   from `$ANY` to `$STRING`. 3 goldens.
2. **A Swagger 2 parameter is typed from its own facts** (#145). apidef had
   looked for them under a `schema`, which Swagger 2 gives only a body
   parameter. 2,679 arguments take the type their parameter declares, 580 in
   cloudsmith, 2,071 in gitlab, 19 in dingconnect and 9 in petstore: 1,574
   from `$ANY` to `$STRING`, 733 from `$STRING` to `$INTEGER`, 195 from
   `$ANY` to `$BOOLEAN`, and 177 otherwise. 253 gain `ex`, the default or
   example the parameter declares. 1,090 of the 3,240 points change, in 519
   of the 1,707 operations and 290 goldens.
3. **Every allOf member of a request schema is read for fields** (#149).
   codatplatform's `setting` gains `clientId`, `overridesDefaults` and
   `settings` from the members of its request body. 1 golden.
4. **A Swagger 2 body parameter is the request body** (#151), no longer a
   query argument. The 579 that had been arguments leave their points, 405
   in gitlab, 162 in cloudsmith, 7 in petstore and 5 in dingconnect. 417 of
   those points' selectors drop them, and 38 are left with nothing to select
   by. 111 entities gain 495 fields, the bodies' properties and two array
   carriers, and fields already there gain 417 descriptions, 128
   per-operation overrides and 20 formats, and change 9 types, 8 required
   flags, a description and a format. An array body is sent from one field:
   dingconnect's cancellations and estimations, whose carriers are those two
   fields, and petstore's two user list actions, which declare none, since an
   action's request fields are its own. 18 operations re-sort their points.
   579 points change, in 275 operations and 179 goldens. 21 of the new
   fields, file uploads in 20 gitlab goldens (`file`, `avatar`, `key`,
   `certificate`, `chart`, `package`, `content`), are typed with the bare
   string `Any` rather than `` `$ANY` ``. Their properties declare
   `type: file`, and apidef maps a type it does not know to that string,
   in both ports.
5. **A wrapped request body's fields are read through its key** (#159).
   Twelve statuspage entities lose the field named after the wrapper, six of
   them gain the 20 record fields the wrapped bodies declare, and seven
   fields they already had gain a description or a per-operation override.
   12 goldens.
6. **A response's properties are read without changing the definition**
   (#163). The guide had copied a schema two references share into two
   objects, so the union scan counted a union reached through both twice.
   The `protection` of github's `branch` and `short_branch`, the
   `required_pull_request_reviews` of `branch_protection`, and the `payload`
   of `event` each count one union fewer, the count the Go port gives. 4
   goldens.

The other twelve merges move no golden. No server URL here is written in
Postman's `{{name}}` form, and the info block is unchanged in both ports
(#141). No envelope here turns on a composed scalar (#144). Each of the
5,485 path segment variables was already named by its path argument, and
each of the 5,503 path arguments already required (#147). The list, item
envelope and tag rules of #155, #158 and #156 meet no case here. The six Go
merges, #160, #161, #162, #164, #165 and #166, change no TypeScript output.

Read against the definitions at 8.24.0, 8,721 of the 9,058 arguments match
a parameter declared at the same location. Of the 8,705 of those that
declare a type, 8,701 carry it; the other four, statuspage's `start` and
`end`, declare type names that are not standard. The 16 that declare no type
are typed by their name, and 2,216 of the 2,218 declared examples are
carried, the two dropped being empty. 336 more arguments, 332 in gitlab and
4 in petstore, come from Swagger 2 `formData` parameters. apidef still
models those as query arguments and reads no type from them, so 318 do not
carry the type they declare, which voxgig/apidef#150 records. The last is
taxonomy's `kingdom_id`, whose reference the full definition leaves
unresolved. No argument comes from an `in: body` parameter, and every path
argument that fills a placeholder is required. Each field #149, #151 and #159 adds is a property
of a request body the definition declares for one of the entity's
operations: #149's through an allOf member, #151's in a body parameter's
schema, and #159's under the key that wraps the record. The exceptions are
dingconnect's two array carriers, which #151 names itself.

The Go port moves with #138, #145, #149, #151 and #159, entity file for
entity file, and already gave #163's counts. On go/v0.20.0 it reproduces
every golden. Measured at each merge against the goldens the TypeScript
port gives at that merge, the goldens differing under the Go harness's
skips fall from 613 to none, and none starts to differ on the way:

- #149 writes a field's union metadata, so github's
  `integration_installation` and shortcut's `story_slim` match, and their
  counts fall from 240 to 239 and from 14 to 13, the two counts
  voxgig/apidef#160's verification found stale.
- #151 fills the empty fields blocks of cloudsmith's `user_auth_token` and
  six gitlab entities from their bodies, and the block no longer sits out of
  place: 611 to 604.
- #160 names a path's ancestors as the TypeScript port does, in 582 entity
  files: 604 to 63.
- #163 brings github's four union counts to the Go port's: 63 to 59.
- #166 writes an empty fields block after `op`, and keeps the `active` key
  of a request transform, which it had dropped from github's `hook`: 59
  to 2.
- #164 reads named examples in the order they are declared, so github's
  `activity` and `repo` take their fields from the example declared first:
  2 to 0.

#162, #165 and #161 bring the flow steps and the info block into line,
which no golden covers. `make port-diff` follows each gap closing: unions at
#149 and #163, relations at #160, flow steps at #162, info at #165 and #161,
and the last 16 fields, github's, at #164. From #164 on, it finds no
difference over the 15 definitions.

All twelve skip entries now find no differing golden, though each glob still
matches goldens, so each is removed, with the two reasons only they used. The
harness fails an entry whose count is stale, and an entry recounted to zero
would only turn a strict line diff into a count:

- `model/cloudsmith-*/*` (56): 1 at #151 and 55 at #160.
- `model/codatplatform-*/*` (12): 11 at #160 and 1 at #166.
- `model/contentfulcma-*/*` (34): 21 at #160 and 13 at #166.
- `model/foo-*/*-bar.aontu`, `*-qaz.aontu` and `*-yike.aontu` (1 each), and
  `model/petstore-*/*-store.aontu` (1): the empty fields block, at #166.
- `model/github-*/*` (240): 1 at #149, 222 at #160, 4 at #163, 11 at #166
  and 2 at #164.
- `model/gitlab-*/*` (230): 6 at #151, 199 at #160 and 25 at #166.
- `model/learnworlds-*/*` (9) and `model/statuspage-*/*` (14): all at #160.
- `model/shortcut-*/*` (14): 1 at #149, 10 at #160 and 3 at #166.

The TypeScript suite passes 23/23 on the refreshed goldens, main's five
tests among them. The Go harness on go/v0.20.0 passes its 36 tests and
compares all 871 distinct goldens strictly. `make port-diff` finds no
difference over the 15 definitions.

## 2026-10-08 — apidef 8.25.0 and go/v0.21.0

The pins move from 8.24.0 to 8.25.0 and from go/v0.20.0 to go/v0.21.0. The
release carries two merges, voxgig/apidef#172 and #173. 384 of the 1,016
entity goldens change, in 14 of the 18 cases: 122 in gitlab, 107 in github,
49 in cloudsmith, 30 in contentfulcma, 24 in shortcut, 15 in statuspage, 13
in learnworlds, 8 in codatplatform, 5 in dingconnect, 3 in petstore, and 2
each in elementdemo, foo, solar, and taxonomy. Every change is a `bf` key
added to a point. With each `bf` entry stripped, the 768 changed files, the
goldens and their twins, are byte for byte those of 8.24.0, and read as
models they differ in nothing else. No entity is added or removed, no guide
changes, and no golden of the GraphQL cases or of pokeapi changes.

Each change was traced to its merge by generating the corpus at both merges,
with both ports, from an apidef checkout at that merge. At #172 both ports
give the 8.24.0 goldens file for file, and at #173 the 8.25.0 ones. The
release commit after #173 moves only version numbers.

1. **A tag's nested, cut-named, and stored-form item routes take names of
   their own, and a verb keeps a long-named item route's name** (#172). No
   golden moves, in either port.
2. **A point names the properties its JSON request body declares** (#173).
   1,082 of the 4,008 points gain `bf`: 1,019 hold a list of names, 5,959
   in all, and 63 hold `false`, for a body that declares no property.
   No GraphQL point gains it, and no pokeapi point, since no pokeapi
   operation declares a request body.

Read against the definitions, every one of the 4,008 points carries the `bf`
its request body gives. The 1,019 lists are 920 bodies' own properties, 67
bodies whose request transform maps them key by key, 28 wrapped bodies,
which name the record under their key, and 4 array bodies, which name the
field that sends them: petstore's two user list actions, and dingconnect's
cancellations and estimations. Of the 63 `false`, 56 are contentfulcma's:
43 objects that declare an example but no property, 2 that declare
neither, and 11 request bodies with no content. The other 7 are 5
cloudsmith objects with an empty properties block, a codatplatform map, and
a learnworlds object with no property. The 2,926 points without `bf` are
the 768 GraphQL points, 2,141 that declare no request body, and 17 whose
body is not JSON. Two points carry `rb` beside `bf`, petstore's pet create
and update, whose JSON body has an XML alternative. The one JSON request
body no point carries is elementdemo's `POST /auth/token`. 191 of the 5,959
names, on 88 points, name no field of the entity: the arguments of 74
actions, the members of 9 bodies that may be one of several objects, which
the fields do not read, and the bodies of 5 removes.

The Go port moves with #173 point for point. Generated at each merge, its
841 entity models are the 8.24.0 goldens at #172 and the 8.25.0 ones at
#173, and on go/v0.21.0 it reproduces every golden. Both ports' API models
carry the same 1,082 `bf` keys, and `make port-diff` finds no difference
over the 15 definitions.

The TypeScript suite passes 23/23 on the refreshed goldens. The Go harness
on go/v0.21.0 passes its 36 tests and compares all 871 distinct goldens
strictly, and its skip list stays empty.

## Keeping goldens honest

The lesson from both: a stale golden does not announce itself. It sits there
asserting old behaviour, and the longer it sits the more it looks like the
specification. Refresh them deliberately when behaviour changes, and write
down why — that is what this file is for.

## 2026-10-17 — apidef 8.25.3

Recorded by release wave 2026-10-15-0 (voxgig/admin `npm run wave -- record`).
The release moved the goldens (294 files changed, 3443 insertions(+), 6525 deletions(-)); the issues it fixed are listed in the wave's REPORT.md, and the diff is in this commit.
TypeScript suite rc=0; Go suite rc=2.

## 2026-10-23 — apidef 8.25.5 and go/v0.21.3

The pins move from 8.25.3 to 8.25.5, and from go/v0.21.0 to go/v0.21.3.
The Go pin catches up with npm here. 8.25.3 and 8.25.4 were published to
npm only, so the Go harness ran v0.21.0 against goldens refreshed for
8.25.3, which is the failing Go suite the preceding entry records. go/v0.21.3
carries the Go side of 8.25.3, 8.25.4 and 8.25.5.

### What moves

212 operations change entity, in 7 of the 18 cases, and 30 entities go.
235 goldens change and 30 are removed, each with its twin: 530 files. No
operation is added or lost. Every case keeps its point count, and each
point that moves keeps its path and method.

| Case | Entities | Operations that change entity |
|---|---|---|
| petstore | 4 → 4 | 1 DELETE |
| statuspage | 17 → 16 | 1 DELETE |
| learnworlds | 29 → 29 | 1 DELETE |
| codatplatform | 21 → 20 | 1 POST, 1 PUT |
| cloudsmith | 74 → 73 | 28 DELETE, 2 PUT, 1 PATCH |
| gitlab | 274 → 250 | 74 DELETE, 3 PUT, 2 POST, 1 PATCH, 1 HEAD |
| github | 267 → 264 | 65 DELETE, 18 PUT, 9 PATCH, 3 POST |

All of it is one rule of 8.25.4 (voxgig/apidef 5da5807, ported to Go in
49d6343). A method named only from its tag joins the entity a read of its
own path resolved to, when the read carries the same tag. Before, such a
method took its tag's name, so a DELETE answering 204 landed on a wrapper
entity named after the tag, or on a stub entity of its own. GitHub's
`DELETE /repos/{owner}/{repo}` now belongs to `full_repository` rather than
`repo`, and the label and milestone deletes to `label` and `milestone`.
The 30 entities that go held nothing but such routes. 24 are gitlab's:
`tag`, `wiki`, `deployment` and the rest each held only a DELETE whose
`GET` another entity owns. The other two rules of 8.25.4, current API
versions over deprecated ones and sub-resource envelopes folding to their
record, move no golden here.

The rest follows from the moves. An entity's fields, ancestors and id
descriptor come from the routes it holds. A wrapper that loses routes loses
what they brought, and an owner that gains a write gains its body's fields.

- Petstore's `store` loses its `order` ancestor with the order DELETE.
- Cloudsmith's `org` loses a `members` field and a `service` ancestor that
  a team route gave it. Its `repo` gives the privileges PUT to
  `repository_privilege_dict`, so the repository's own PATCH takes the
  `update` slot rather than `patch`.
- Six entities lose their id descriptor, since their only item route moved
  to its owner: gitlab's `branch`, `environment`, `feature_flag`,
  `integration` and `release`, and github's `private_registry`.
- Four routes gain the parent rename their owners already had. Gitlab's
  issue metric image routes rename `issue_iid` to `issue_id`, and
  cloudsmith's member refresh and remove routes rename `member` to
  `member_id`.

### A defect this run found, fixed in 8.25.5

On 8.25.4 a joining method still looked for actions with its tag as the
resource. A route whose second-last segment is the tag gained an action,
and so did the read it joined. Seven routes did: GitHub's dependabot
repository access, forks, organization personal access tokens and token
requests, and GitLab's changelog, merge request context commits and
`personal_access_tokens/self`. The worst was GitHub's
`dependabot_repository_access_detail`: its list became an action point and
the entity lost all 46 of its fields. On 8.25.5 it keeps them and gains the
two its PATCH body declares.

apidef 8.25.5 (voxgig/apidef 87d823e) leaves a path's actions to the read a
method joins. It also records a join in the base guide only where the join
changes the entity, so a path its shape already names keeps the shape's
reasons. Contentfulcma, whose base guide comments 8.25.4 rewrote on 98
lines, no longer changes at all. Against 8.25.4's output, 8.25.5 differs
in the models of those six entities and in guide comments, nothing else.

### Verification

- v1 `npm test` on 8.25.5 passes 23/23, strictly. Its port-diff self-test
  `status-on-stderr` used to fail on macOS, where bash 3.2 prints
  "Terminated: 15" on stderr when `make port-diff` kills its status loop.
  The target now waits on the loop it kills, which keeps the notice quiet.
- On go/v0.21.3, `go vet ./...` is clean and `go test -count=1 ./...`
  passes its 36 tests, comparing 840 distinct goldens strictly with none
  skipped. `goldenSkips` stays empty.
- `make port-diff` compares 15 cases and finds no difference.
- apidef's own Go golden tests, `TestValidateGuide`, `TestValidateModel`
  and `TestValidateModelData`, pass against this corpus. The last reads
  `ts/test/model-ref`, which 8.25.5 refreshes for petstore's order DELETE.
- `make comments`, `make deps`, the root `npm test` and the prose gate are
  clean.

## 2026-11-09 — apidef 8.32.1 and go/v0.28.1

The pins move from 8.25.5 to 8.32.1, and from go/v0.21.3 to go/v0.28.1. In
between lie ten npm releases, 8.26.0 to 8.32.1, and eleven Go releases,
0.22.0 to 0.28.1. Each release's Go side shipped with its npm side, so both
pins move together.

### What moves

597 goldens change, 1 is added and 3 are removed, each with its twin: 1202
files. The routes hold still. No case gains or loses an operation. 18
operations become lists, 4 change entity, and 2 entities go.

| Releases | Goldens changed | Cases |
|---|---|---|
| 8.26.0 to 8.29.0 | 228 | 13 |
| 8.30.0 and 8.30.1 | 74, 1 added, 3 removed | 5 |
| 8.31.0 | 161 | 3 |
| 8.32.0 | 452 | 12 |
| 8.32.1 | 3 | 1 |

A golden that more than one release touched counts once per release, so the
column sums past 597.

**8.26.0 to 8.29.0.** The 18 operations that become lists are routes whose
trailing parameter filters a page of records, which 8.28.0 reads as a
filtered list rather than a keyed load (voxgig/apidef#190): 9 in github, 5
in cloudsmith, 2 in codatplatform, and 1 each in foo and gitlab. Around
them, identities come from the record field the item route takes (#167,
#192, #193), a single item reads past an `info` or `meta` object (#184,
#200), a map of records or a random route keys no record (#199, #201),
and the update flow step never marks the record's identity (#202). 8.29.0
also marks every field apidef adds with no schema property declaring it
with `syn: true`, which 183 fields gain.

**8.30.0 and 8.30.1.** These are the releases that move routes.

- **Entity names:** an entity is named without its operation verb (#182),
  so dingconnect's `list_transfer_record` becomes `transfer_record`.
- **Verb routes:** a verb route named only from its tag joins the entity
  that owns its collection (#183). That takes codatplatform's
  `refresh_data` and learnworlds' `reporting`, whose only routes join
  `company` and `user`. GitHub's `GET /users/{username}/starred` moves from
  `activity` to `user` the same way.
- **Request transforms:** the base guide writes no request transform
  (#154), so 1380 guide lines go and the model takes its request transform
  from the operation step.
- **Ignored headers:** the `Accept`, `Content-Type` and `Authorization`
  header parameters that OpenAPI 3 says to ignore drop out of every point
  (#186).

8.30.1 fixed two regressions of 8.30.0 that this corpus showed. One was #183
reaching past the verb routes it was meant for. The other was #187 and #188
reading a list from a record's own lists. A third went unseen until a review
of this refresh found it, and 8.32.1 fixes it.

**8.31.0.** An OpenAPI 3.0 field declared `nullable: true` keeps its null
(#153, by Hüseyin Tunay Çelik). 831 types become
`` [`$ONE`, [X, `$NULL`]] ``, in github, shortcut and codatplatform, and
nothing else moves.

**8.32.0.** Two additions, and nothing else.

- **Argument serialization:** every query, header and cookie argument
  records its `style` and `explode`, resolved against its location's
  defaults (#148). That is 6098 arguments, 5798 `form` and 300 `simple`.
  484 have `explode: false`, among them 184 GitLab Swagger 2 arrays that
  declare no `collectionFormat` and so are `csv`.
- **Page metadata:** a list names where its page keeps its total, cursor,
  has-more flag and next link (#204). That is 130 roles on the lists of
  seven cases: 122 totals and 8 next links. GitHub's `total_count` is 71 of
  them, and learnworlds' `meta.totalItems` 30.

The other fixes of 8.32.0 move no golden. A classifier or lookup route keys
no record (#201), but every such route in the corpus is either a
collection of its classifier, written to, or already a list. #206 and #180
change no output.

**8.32.1.** One fix (#214). #187 made a list read its records past an object
named for its entity, which is right for a page that echoes its parent. It
also took learnworlds' `GET /v2/users/{id}/user-role`, whose route ends in
the object's name, to `body.assigned_courses` in place of the role. A list
whose route ends in the name of an object in its response now reads that
object, so the route reads `body.user_role` again. That is what it read on
8.25.5, so across this refresh its `res` holds still.

### Verification

- v1 `npm test` on 8.32.1 passes 23/23, strictly.
- On go/v0.28.1, `go vet ./...` is clean and `go test -count=1 ./...`
  passes its 36 tests, comparing 838 distinct goldens strictly with none
  skipped. That is two fewer than before, one added and three removed.
  `goldenSkips` stays empty.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- apidef's own Go golden tests, `TestValidateGuide`, `TestValidateModel`
  and `TestValidateModelData`, pass against this corpus.
- `make comments`, `make deps` and the root `npm test` are clean.
- The lockfile keeps `shape` at 11.4.1. A fresh install of 8.32.1 outside a
  lockfile currently resolves `shape` 12.0.0, which jostraca 0.41.0 cannot
  load, so `npm ci` reproduces these goldens and a fresh `npm install` does
  not.

## 2026-11-19 — apidef 8.32.3 and go/v0.28.3

The pins move from 8.32.1 to 8.32.3, and from go/v0.28.1 to go/v0.28.3. In
between lie two npm releases, 8.32.2 and 8.32.3, and two Go releases, 0.28.2
and 0.28.3. Each release's Go side shipped with its npm side, so both pins move
together.

### What moves

Two goldens change, each with its twin: 4 files. No route changes and no
entity comes or goes. One operation goes: taxonomy `domain`'s `create`, whose
only route moves into its `update`.

| Release | Goldens changed | Cases |
|---|---|---|
| 8.32.2 | 1 | 1 |
| 8.32.3 | 1 | 1 |

**8.32.2.** A create made only of actions on the record joins the entity's
`update` (voxgig/apidef#218). Taxonomy's `domain` has no create route, only
`POST /{year}/domain/{did}/revoke`, and 8.32.1 emitted that action as
`domain`'s `create`, so a plain create sent a revoke. `domain` now has no
`create`, and its `update` carries the `revoke` point after
`PATCH /{year}/domain/{id}`. The point moves byte for byte, and the verb is
still reached through `update` with `$action: revoke`.

**8.32.3.** An operation that sends a body takes what it requires of each
property the request declares from the request alone (#222). GitHub's
`PATCH /user` declares `name`, `email`, `blog`, `company`, `location`,
`hireable` and `bio` with no `required` list, while the private user it
returns requires all seven. On 8.32.2 the response made each of them required
for `patch`, with the response's nullable type. Now the request decides, so
the seven `patch` entries on `user`'s fields go, and the fields themselves
hold still.

The releases' other changes move no golden:
- A moved point keeps its guide op's `live` setting, which no case here sets.
- The dependency refresh in 8.32.2 raises apidef's Go module to `go 1.26.0`,
  so `v1/go/go.mod` declares it too, and its indirect requirements follow
  apidef's.

### Verification

- v1 `npm test` on 8.32.3 passes 23/23, strictly. It passed 23/23 on 8.32.1
  before the move and on 8.32.2 along the way.
- On go/v0.28.3, `go vet ./...` is clean and `go test -count=1 ./...` passes
  its 36 tests, comparing 838 distinct goldens strictly with none skipped.
  `goldenSkips` stays empty.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- apidef's own Go golden tests, `TestValidateGuide`, `TestValidateModel` and
  `TestValidateModelData`, pass against this corpus at v8.32.3.
- `make comments`, `make deps` and the root `npm test` are clean.
- The lockfile moves only apidef and the two logging packages 8.32.2 pins
  exactly, `pino` 10.4.0 and `pino-pretty` 13.2.0. It keeps `shape` at 11.4.1
  and `jostraca` at 0.41.0.

## 2026-11-20 — apidef 8.33.0 and go/v0.29.0

The pins move from 8.32.3 to 8.33.0, and from go/v0.28.3 to go/v0.29.0. In
between lies one release on each side, 8.32.4 and go/v0.28.4. Each release's
Go side shipped with its npm side, so both pins move together.

### What moves

865 goldens change, each with its twin: 1,730 files. 211 change in place, 24
guides and 187 entity models; 350 entity models go and 304 arrive. 13 of the
18 cases move, and across the eleven whose models move, the entity count falls
from 791 to 745.

| Release | Goldens changed | Cases |
|---|---|---|
| 8.32.4 | 0 | 0 |
| 8.33.0 | 865 | 13 |

**8.32.4** moves no golden. It rewords the warning a create made only of an
action raises.

**8.33.0** applies the maintainer's guide rulings 1 to 41 and twelve shared
corrections (voxgig/apidef#223), which change how a route becomes an entity
and an operation. Three of them account for most of the movement here:

- **A record several collections answer names them all.** Taxonomy's
  `domain`, `kingdom` and `phylum` collections all answer the `Taxon` record,
  so their six routes now belong to one entity, `taxon`, and taxonomy goes
  from four entities to two.
- **A record named in the definition's namespace drops the prefix.** GitLab's
  `api_entities_branch`, `api_entities_badge` and `api_entities_award_emoji`
  become `branch`, `badge` and `award_emoji`; GitHub's `actions_variable` and
  `actions_public_key` become `variable` and `public_key`; Cloudsmith's
  `organization_invite` and `organization_team` become `invite` and `team`.
- **A command folds into the entity it acts on.** Shortcut's `bulk` route
  moves into `story`, and its `enable` and `disable` routes into
  `entity_template` and `iteration`; GitHub's `add` route moves into
  `simple_user`.

| Case | Entities | Entity models gone / new / changed |
|---|---|---|
| github | 264 → 239 | 101 / 76 / 85 |
| gitlab | 250 → 231 | 174 / 155 / 56 |
| cloudsmith | 73 → 84 | 28 / 39 / 11 |
| contentfulcma | 37 → 37 | 17 / 17 / 11 |
| shortcut | 35 → 28 | 9 / 2 / 9 |
| learnworlds | 28 → 27 | 8 / 7 / 9 |
| codatplatform | 19 → 16 | 9 / 6 / 3 |
| taxonomy | 4 → 2 | 3 / 1 / 0 |
| pokeapi | 48 → 48 | 1 / 1 / 0 |
| statuspage | 16 → 16 | 0 / 0 / 2 |
| dingconnect | 17 → 17 | 0 / 0 / 1 |

elementdemo and petstore change in their base guides only.

### Two readings worth a ruling

The goldens record what 8.33.0 writes. Two of its readings look unintended:

- Shortcut's `GET /api/v3/search` now forms an entity named `v3n`: the guide
  reads `search` as a verb with the version segment `v3` as its noun
  (`noun-before-verb=v3`). It was `search` on 8.32.3.
- GitHub's secret `PUT` routes, the repository's and the environment's
  `PUT .../secrets/{secret_name}`, belong to an entity named `empty_object`,
  after the empty schema their responses declare (`cmp-primary`), while the
  other methods of their paths form `secret`. That reading predates this
  release: on 8.32.3 the same routes sat in `empty_object` beside
  `actions_secret`. (Corrected in the 8.33.1 notes below; this entry first
  said the routes moved there in 8.33.0.)

### A Go gap this refresh found

go/v0.29.0 writes one golden differently: GitLab's
`api_entities_integration_basic`, whose `update` op holds 156 points. Both
ports write the same 156 points, line for line, in a different order from the
28th on. `sortPoints` compares two points' `$action` only when both have one,
and the two `ewm` points have none, so among points with one `exist` key the
comparison is not a total order: `drone_ci` sorts before `emails_on_push`,
which ties with the action-less `ewm`, which sorts before `drone_ci`. V8's
sort and Go's stable sort settle that cycle differently. The skip list in
`v1/go/validate_test.go` registers the golden with a count of 1 until apidef
gives the comparison a total order in both ports.

The refresh also clears a register in apidef itself: its `TestValidateGuide`
listed taxonomy's `domain`, `kingdom` and `phylum` as names the old golden
declared and the Go port no longer did. Against these goldens the divergence
is gone, and the test asks for that entry to be deleted.

### Verification

- v1 `npm test` on 8.33.0 passes 23/23, strictly. It passed 23/23 on 8.32.3
  before the move and on 8.32.4 along the way, where no golden moved.
- On go/v0.29.0, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 791 distinct goldens strictly with 1 skipped, the GitLab golden
  above. On go/v0.28.4, before the goldens moved, it compared 838 strictly
  with none skipped.
- `make port-diff` compares 15 cases and finds one difference, the order of
  that `update` op's points in GitLab. The three GraphQL cases are dumped by
  the TypeScript port only, as expected.
- apidef's own Go golden tests at v0.29.0: `TestValidateModel` and
  `TestValidateModelData` pass against this corpus, and `TestValidateGuide`
  reports taxonomy's registered divergence repaired.
- `make comments`, `make deps` and the root `npm test` are clean.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.29.0 requires what v0.28.3 did.

## 2026-11-21 — apidef 8.33.1 and go/v0.29.1

The pins move from 8.33.0 to 8.33.1, and from go/v0.29.0 to go/v0.29.1: one
release on each side, shipped together from one commit.

### What moves

102 goldens change, each with its twin: 204 files. 91 change in place, 11
guides and 80 entity models; 6 entity models go and 5 arrive. 12 of the 18
cases move, and the entity count falls from 937 to 936.

| Release | Goldens changed | Cases |
|---|---|---|
| 8.33.1 | 102 | 12 |

**8.33.1** (voxgig/apidef#228) settles the three follow-ups the 8.33.0 notes
recorded:

- **The points of an operation have a total order.** Among points with as
  many `exist` keys, a plain point now sorts before an action point, actions
  sort by `$action`, and then `exist` decides. Before, points that tied kept
  their input order, and where an operation mixed plain and action points the
  comparison had no total order at all. 72 entity models change only in the
  order of their points, across ten cases: Linear 24, GitLab 17, GitHub 14,
  the GitHub GraphQL schema 7, and six cases with three or fewer.
- **A version segment ends the noun walk.** A trailing verb names the noun
  before it, and the walk took the nearest literal, so a verb straight after a
  version segment was named for the version. The verb now names the route:
  Shortcut's `GET /api/v3/search` forms `search` again, where 8.33.0 formed
  `v3n`; GitLab's `/api/v4/search` and `/api/v4/packages/conan/v1/ping` form
  `search` and `ping`, not `v4n` and `v1n`; and PokeAPI's `/api/v2/move/`
  routes form `move`, not `v2n`.
- **An object schema with no properties names nothing.** GitHub's
  `empty-object` named the entity `empty_object` after itself, out of eleven
  of the routes that answer it. They now join the entities their paths give:
  four of the five secret `PUT`s join `secret` and the fifth
  `dependabot_secret`, the two `rerun` routes join `run` and `job`, the two
  `rerequest` routes join `check_run` and `check_suite`, the code-scanning
  default-setup `PATCH` joins `full_repository`, and the `PUT` of the OIDC
  `sub` claim joins `sub`.
  Cloudsmith's badge route answers `PackageVersionBadge`, an object with no
  properties, and is named by its tag: `badge`, where it was `version`. In
  `foo`, whose components declare no properties either, only the base guide's
  `# why` comments change.

| Case | Entities | Entity models gone / new / changed |
|---|---|---|
| linear (GraphQL) | 86 → 86 | 0 / 0 / 24 |
| github | 239 → 238 | 1 / 0 / 22 |
| gitlab | 231 → 231 | 2 / 2 / 17 |
| github (GraphQL) | 65 → 65 | 0 / 0 / 7 |
| learnworlds | 27 → 27 | 0 / 0 / 3 |
| cloudsmith | 84 → 84 | 1 / 1 / 2 |
| statuspage | 16 → 16 | 0 / 0 / 2 |
| shortcut | 28 → 28 | 1 / 1 / 1 |
| codatplatform | 16 → 16 | 0 / 0 / 1 |
| contentfulcma | 37 → 37 | 0 / 0 / 1 |
| pokeapi | 48 → 48 | 1 / 1 / 0 |

foo changes in its base guide only.

### A correction to the 8.33.0 notes

Those notes said GitHub's secret `PUT` routes moved into `empty_object` in
8.33.0. They did not: they were already there on 8.32.3, and 8.33.0 only
renamed the other methods of their paths from `actions_secret` to `secret`.
The entry above is corrected. `empty_object` was a long-standing reading, and
8.33.1 removes it.

### The Go port reproduces every golden again

go/v0.29.1 writes GitLab's `api_entities_integration_basic` as the TypeScript
port does, so the skip list in `v1/go/validate_test.go` is empty again and the
README says so. A basic flow's steps now read an operation's last plain
point, not its last point, so the new order cannot lend a step an action's
arguments; flows are not goldens here, and apidef's own suite pins that.

### Verification

- v1 `npm test` on 8.33.1 passes 23/23, strictly, with nothing skipped. On
  8.33.0, before the move, it passed in this pull request's first CI run.
- Regenerating from the published 8.33.1 writes, byte for byte, the goldens
  first generated from the release candidate, linked in locally before the
  release.
- On go/v0.29.1, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 791 distinct goldens strictly with none skipped.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- apidef's own Go golden tests at the released commit, `TestValidateGuide`,
  `TestValidateModel` and `TestValidateModelData`, pass against this corpus.
- `make comments`, `make deps` and the root `npm test` are clean.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.29.1 requires what v0.29.0 did.

## 2026-11-23 — apidef 8.33.2 and go/v0.29.2

The pins move from 8.33.1 to 8.33.2, and from go/v0.29.1 to go/v0.29.2: one
release on each side, shipped together from one commit.

### What moves

4 goldens change, each with its twin: 8 files. 3 guides change in place; 1
entity model goes and 1 arrives. 2 of the 18 cases move, and the entity count
stays at 936.

| Release | Goldens changed | Cases |
|---|---|---|
| 8.33.2 | 4 | 2 |

**8.33.2** (voxgig/apidef#234) narrows a rule of 8.33.1: an object schema
with no properties names nothing only when it is closed, with
`additionalProperties: false`. An open one may hold fields its definition
leaves undeclared, so it names its entity again.

- Cloudsmith's badge route answers `PackageVersionBadge`, an object with no
  properties that is not closed, and forms `version` again, where 8.33.1
  formed `badge` after its tag.
- In `foo`, whose components set `additionalProperties: true`, only the base
  guide's `# why` comments change, back to what 8.33.0 wrote.
- GitHub's `empty-object` is closed, so its eleven routes keep the entities
  their paths give them in 8.33.1, and no GitHub golden moves.

Every changed file is byte for byte what the 8.33.0 refresh recorded for it.

| Case | Entities | Entity models gone / new / changed |
|---|---|---|
| cloudsmith | 84 → 84 | 1 / 1 / 0 |

foo changes in its base guide only.

The release also carries voxgig/apidef#231, which fixes two crashes of the
guide, and #233, a test of apidef's own; neither moves a golden here.

### Verification

- v1 `npm test` on 8.33.2 passes 23/23, strictly, with nothing skipped.
- Regenerating from the published 8.33.2 writes, byte for byte, the goldens
  first generated from the release candidate, linked in locally before the
  release.
- On go/v0.29.2, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 791 distinct goldens strictly with none skipped.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- apidef's own Go golden tests at the released commit, `TestValidateGuide`,
  `TestValidateModel` and `TestValidateModelData`, pass against this corpus.
- `make comments`, `make deps` and the root `npm test` are clean.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.29.2 requires what v0.29.1 did.

## 2026-11-25 — apidef 8.33.3 and go/v0.29.3

The pins move from 8.33.2 to 8.33.3, and from go/v0.29.2 to go/v0.29.3: one
release on each side, shipped together from one commit.

### What moves

60 entity models change, each with its twin: 120 files. No guide changes,
6 of the 18 cases move, and the entity count stays at 936.

| Release | Goldens changed | Cases |
|---|---|---|
| 8.33.3 | 60 | 6 |

**8.33.3** (voxgig/apidef#238) takes a field's requiredness from its parent's
`required` list only. Before, an object-typed field that listed required
fields of its own was marked required itself, whatever its parent said.

- 111 fields move from `r: true` to `r: false`. GitHub's `protected-branch`
  is typical: `allow_deletions` is an object that requires `enabled`, but
  the branch requires only `url`, so `allow_deletions` is optional.
- A field's per-operation record follows: it is written only where an
  operation's requiredness differs from the field's. 13 fields drop one,
  because the request now agrees with the field (GitLab's draft note
  `position`). 10 fields gain one, because the request differs from the
  field (GitHub's `tagger` is optional when a tag is created; branch
  protection's update requires `enforce_admins`).

| Case | Entities | Entity models changed |
|---|---|---|
| cloudsmith | 84 | 3 |
| dingconnect | 17 | 1 |
| github | 238 | 48 |
| gitlab | 231 | 2 |
| shortcut | 28 | 4 |
| statuspage | 16 | 2 |

The release also carries voxgig/apidef#237. It keeps the first of a
repeated parameter, with a warning, and lets an operation's parameter
override the path's. No definition here repeats a parameter, and no
golden moves for it.

### Verification

- v1 `npm test` on 8.33.3 passes 23/23, strictly, with nothing skipped.
- On go/v0.29.3, `go vet ./...` is clean and `go test -count=1 ./...` passes.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- `make comments`, `make deps` and the root `npm test` are clean.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module.

## 2026-11-25 — apidef 8.34.0 and go/v0.30.0

The pins move from 8.33.3 to 8.34.0, and from go/v0.29.3 to go/v0.30.0:
one release on each side, shipped together from one commit.

### What moves

21 goldens change, each with its twin: 42 files, all in the GitLab case.
Its 2 guides and 16 entity models change in place; 3 entity models go and 2
arrive, so the entity count falls from 936 to 935.

| Release | Goldens changed | Cases |
|---|---|---|
| 8.34.0 | 21 | 1 |

**8.34.0** (voxgig/apidef#239) moves 24 GitLab routes:

- **`authorize` is a verb word.** Its 20 `.../authorize` routes were the
  entity `authorize`, or an action spelt with the literal before it; each now
  acts on its resource with the action `authorize`, as
  `POST /api/v4/projects/{id}/uploads/authorize` is `upload` with
  `authorize`, and `PUT .../nuget/authorize` is `package` with
  `nuget_authorize`. The `authorize` entity is gone, and `import` arrives
  for `/groups/import/authorize` and `/projects/import/authorize`, which
  `POST /api/v4/import/github/gists` joins.
- **A dotted segment is named before its first dot.** `Release.gpg` beside
  `Release` is `release` with the action `release_gpg`, where it was the
  entity `release_gpg`; `Marshal.4.8` is `marshal`, where it was
  `marshal48`.

| Case | Entities | Entity models gone / new / changed |
|---|---|---|
| gitlab | 231 → 230 | 3 / 2 / 16 |

### Verification

- v1 `npm test` on 8.34.0 passes 23/23, strictly, with nothing skipped.
- Every GitLab golden that 8.34.0 keeps or changes is byte for byte what the
  release candidate, linked in locally before the release, generated.
- On go/v0.30.0, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 790 distinct goldens strictly with none skipped.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- apidef's own Go golden tests at the released commit, `TestValidateGuide`,
  `TestValidateModel` and `TestValidateModelData`, pass against this corpus.
- `make comments`, `make deps` and the root `npm test` are clean.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.30.0 requires what v0.29.3 did.

## 2026-11-26 — apidef 8.34.1 and go/v0.30.1

The pins move from 8.34.0 to 8.34.1, and from go/v0.30.0 to go/v0.30.1: one
release on each side, shipped together from one commit.

### What moves

4 goldens change, each with its twin: 8 files, all in the GitLab case. Its 2
guides and 1 entity model change in place, and 1 entity model goes, so the
entity count falls from 935 to 934.

| Release | Goldens changed | Cases |
|---|---|---|
| 8.34.1 | 4 | 1 |

**8.34.1** (voxgig/apidef#253) settles voxgig/apidef#240. When the walk for
the noun before a trailing verb meets a version segment, only the path's first
one ends it, as `v3` does in `/api/v3/search`; a later one versions a sub-API
and is skipped. GitLab's `GET /api/v4/packages/conan/v1/ping` passes Conan's
`v1` and reads `conan`: it joins the `conan` entity as a `load` route, where
8.33.1 to 8.34.0 formed an entity of its own, `ping`. Of the 74 GitLab paths
with two version segments, it is the only one whose name moves.

| Case | Entities | Entity models gone / new / changed |
|---|---|---|
| gitlab | 230 → 229 | 1 / 0 / 1 |

### Verification

- v1 `npm test` on 8.34.1 passes 23/23, strictly, with nothing skipped.
- Regenerating from the published 8.34.1 writes, byte for byte, the goldens
  first generated from the release candidate, linked in locally before the
  release.
- On go/v0.30.1, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 789 distinct goldens strictly with none skipped.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- apidef's own Go golden tests at the released commit, `TestValidateGuide`,
  `TestValidateModel` and `TestValidateModelData`, pass against this corpus.
- `make comments`, `make deps` and the root `npm test` are clean.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.30.1 requires what v0.30.0 did.

## 2026-11-27 — apidef 8.35.0 and go/v0.31.0

The pins move from 8.34.1 to 8.35.0, and from go/v0.30.1 to go/v0.31.0: one
release on each side, shipped together from one commit (voxgig/apidef#256).

### What moves

No golden changes, and the entity count stays at 934. The release carries
four changes, and three of them reach only the flows, which this corpus does
not pin:

| Change | Pull request | Reaches |
|---|---|---|
| A basic flow writes a patch step after the update step | voxgig/apidef#255 | flows |
| A flow's closing list follows its remove, and its load follows its update | voxgig/apidef#252 | flows |
| A basic flow switches off a step whose point is not a JSON record | voxgig/apidef#252 | flows |
| A collection named for a verb keeps its plain create | voxgig/apidef#252 | guides, entity models |

The fourth withdraws an action where a literal-only collection path ends in a
verb word naming the entity of an item route keyed directly beneath it, and
writes `own-collection=<entity>` into that path's `# why` note. Every guide
and entity model twin is regenerated byte for byte, `# why` notes included,
so no route in the 18 cases has that shape.

### Verification

- v1 `npm test` on 8.35.0 passes 23/23, strictly, with nothing skipped, and
  rewrites all 970 `.gen.aontu` twins without a byte changing.
- On go/v0.31.0, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 789 distinct goldens strictly with none skipped.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- apidef's own Go golden tests at the released commit, `TestValidateGuide`,
  `TestValidateModel` and `TestValidateModelData`, pass against this corpus.
- `make comments`, `make deps` and the root `npm test` are clean.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.31.0 requires what v0.30.1 did.

## 2026-11-27 — apidef 8.36.0 and go/v0.32.0

The pins move from 8.35.0 to 8.36.0, and from go/v0.31.0 to go/v0.32.0: one
release on each side, shipped together from one commit (voxgig/apidef#260).

### What moves

No golden changes, and the entity count stays at 934. The release carries
two changes:

| Change | Pull request | Reaches |
|---|---|---|
| The guide reports the routes its own evidence contests, as near misses | voxgig/apidef#257 | a new report file, no guide or model |
| `pick` is a verb word, a `Schema` suffix is a command affix, and a vowelless last word keeps its `s` | voxgig/apidef#258 | guides, entity models |

The second renames a route only where a definition has one of those three
shapes. No route in the 18 cases has one: every guide and entity model twin
regenerates byte for byte, `# why` notes included.

The first writes nothing into the goldens. With the `why` traces on, as the
v1 harness runs, apidef now writes `apidef-near-misses.txt` in the working
directory beside `apidef-warnings.txt`. For this suite that is `v1/`, and
`.gitignore` now ignores the report there as it ignores the warnings. The
Go harness writes no report.

### Verification

- v1 `npm test` on 8.36.0 passes 23/23, strictly, with nothing skipped, and
  rewrites all 970 `.gen.aontu` twins without a byte changing.
- On go/v0.32.0, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 789 distinct goldens strictly with none skipped.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- apidef's own Go golden tests at the released tree, `TestValidateGuide`,
  `TestValidateModel` and `TestValidateModelData`, pass against this corpus.
- `make comments`, `make deps` and the root `npm test` are clean.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.32.0 requires what v0.31.0 did.

## 2026-12-08 — apidef 8.37.0 and go/v0.33.0

The pins move from 8.36.0 to 8.37.0, and from go/v0.32.0 to go/v0.33.0: one
release on each side, shipped together from one commit (voxgig/apidef#266).
It is the first of five steps from 8.36.0 to 8.39.0, taken one release to a
commit, so that each commit's golden diff belongs to one release.

### What moves

19 goldens change, each with its twin: 38 files. Every one of the 18 final
guides gains two empty blocks at its end, and GitLab's base guide gains one
line. No entity model changes, and the entity count stays at 934.

| Change | Pull request | Reaches |
|---|---|---|
| The guide declares security schemes and servers | voxgig/apidef#266 | every final guide: an empty `security` and `server` block |
| A binary point gets a `binary` entry in the guide, and `bn` in the model | voxgig/apidef#261 | GitLab's base guide: one line |
| A guide action can be switched off | voxgig/apidef#261 | guides, where #252's rule withdraws an action |
| An upload session is recognised | voxgig/apidef#261 | entity models, where a `PATCH` appends in a known dialect |
| File flows: the steps that move a file | voxgig/apidef#262 | flows |
| The client-credentials exchange comes from the declared flow | voxgig/apidef#267 | `info.security` |

The final guide now writes `guide: security` and `guide: server`, the
schemes and servers a project's guide declares. No case here declares one,
so both are empty.

GitLab's `GET /api/v4/projects/{id}/snapshot` answers `application/x-tar`
with a `file` schema, so its action is a binary point and the base guide
writes `action: "snapshot": binary: {}` after the action's own line. It holds
none of the facts `bn` records, so the entry is empty, the point carries no
`bn`, and GitLab's entity models do not move.

No other route in the 18 cases has the shape the other changes need: no
action withdrawn by #252's rule (as the 8.35.0 notes found), no appending
`PATCH`, and no client-credentials flow. Every other guide and entity model
twin regenerates byte for byte, `# why` notes included. This corpus does not
pin flows or `info`.

### Verification

- v1 `npm test` on 8.37.0 passes 23/23, strictly, with nothing skipped, and
  every changed golden is byte for byte its twin.
- On go/v0.33.0, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 789 distinct goldens strictly with none skipped.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.33.0 requires what v0.32.0 did.

## 2026-12-08 — apidef 8.37.1 and go/v0.33.1

The pins move from 8.37.0 to 8.37.1, and from go/v0.33.0 to go/v0.33.1: one
release on each side, shipped together from one commit (voxgig/apidef#270).

### What moves

No golden changes, and the entity count stays at 934. The release carries one
change: apidef removes the flow files a run no longer writes, as it already
removed entity files. It reaches only the flow files in an output folder,
which this corpus does not pin.

### Verification

- v1 `npm test` on 8.37.1 passes 23/23, strictly, with nothing skipped, and
  rewrites all 970 `.gen.aontu` twins without a byte changing.
- On go/v0.33.1, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 789 distinct goldens strictly with none skipped.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.33.1 requires what v0.33.0 did.

## 2026-12-08 — apidef 8.38.0 and go/v0.34.0

The pins move from 8.37.1 to 8.38.0, and from go/v0.33.1 to go/v0.34.0: one
release on each side, shipped together from one commit (voxgig/apidef#271).

### What moves

No golden changes, and the entity count stays at 934. The release carries
three changes:

| Change | Reaches |
|---|---|
| The client-credentials exchange requests the scopes the security lists name, not every declared scope | `info.security.exchange` |
| Token URL origins are compared after RFC 3986 normalization | `info.security.exchange` |
| apidef's own build holds `tar` at 8.x and builds Go on go1.26.11 | apidef's development dependencies and its `go.mod` toolchain line |

The first two reach only the exchange a client-credentials flow declares, and
no definition here declares one: petstore's implicit flow is the only OAuth2
flow in the corpus. The third changes no output. The module's new `toolchain`
line applies to apidef's own builds, not to a module that requires it, so
`v1/go/go.mod` keeps its `go 1.26.0` floor and no toolchain line.

### Verification

- v1 `npm test` on 8.38.0 passes 23/23, strictly, with nothing skipped, and
  rewrites all 970 `.gen.aontu` twins without a byte changing.
- On go/v0.34.0, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 789 distinct goldens strictly with none skipped.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.34.0 requires what v0.33.1 did.

## 2026-12-08 — apidef 8.38.1 and go/v0.34.1

The pins move from 8.38.0 to 8.38.1, and from go/v0.34.0 to go/v0.34.1: one
release on each side, shipped together from one commit (voxgig/apidef#272).

### What moves

No golden changes, and the entity count stays at 934. The release keeps, of
the scopes the security lists name, only those the client-credentials flow
declares, and warns about each one it drops. Like 8.38.0, it reaches only the
exchange such a flow declares, and no definition here declares one.

### Verification

- v1 `npm test` on 8.38.1 passes 23/23, strictly, with nothing skipped, and
  rewrites all 970 `.gen.aontu` twins without a byte changing.
- On go/v0.34.1, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 789 distinct goldens strictly with none skipped.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.34.1 requires what v0.34.0 did.

## 2026-12-08 — apidef 8.39.0 and go/v0.35.0

The pins move from 8.38.1 to 8.39.0, and from go/v0.34.1 to go/v0.35.0: one
release on each side, shipped together from the release commit that follows
voxgig/apidef#274.

### What moves

Every entity model golden changes, each with its twin: 934 goldens, 1868
files, across all 18 cases. Each point gains one line, `cr`, and nothing else
changes: no line goes, no guide moves, and the entity count stays at 934.

The release records what the definition says about each operation's
credential (voxgig/apidef#274). Every entity operation point carries `cr`:

| Value | When |
|---|---|
| `required` | every alternative of the operation's resolved security list names a scheme |
| `optional` | an alternative names no scheme |
| `none` | the list is empty, or neither the definition nor the guide declares a scheme |
| `unspecified` | a scheme is declared but no list applies, or the definition is a GraphQL schema |

The release also counts the definition's operations by the same four values
in `main.kit.info.credential`. This corpus does not pin `info`, so the counts
appear in no golden. `make port-diff` compares them, and they count every
operation, including those no entity models: elementdemo's counts hold one
`none` that none of its points shows, `POST /auth/token`, whose own list is
`[]` and whose `token` entity the guide switches off as an auth exchange.

| Case | Points | `required` | `none` | `unspecified` |
|---|---|---|---|---|
| cloudsmith | 325 | 324 | 1 | 0 |
| codatplatform | 50 | 50 | 0 | 0 |
| contentfulcma | 155 | 155 | 0 | 0 |
| dingconnect | 17 | 0 | 0 | 17 |
| elementdemo | 16 | 16 | 0 | 0 |
| foo | 14 | 0 | 14 | 0 |
| github (OpenAPI) | 1089 | 0 | 1089 | 0 |
| github (GraphQL) | 244 | 0 | 0 | 244 |
| gitlab | 1103 | 0 | 0 | 1103 |
| learnworlds | 91 | 0 | 91 | 0 |
| linear | 456 | 0 | 0 | 456 |
| petstore | 20 | 9 | 0 | 11 |
| pokeapi | 96 | 0 | 96 | 0 |
| shopifystorefront | 68 | 0 | 0 | 68 |
| shortcut | 132 | 132 | 0 | 0 |
| solar | 11 | 0 | 11 | 0 |
| statuspage | 112 | 112 | 0 | 0 |
| taxonomy | 9 | 0 | 9 | 0 |
| **all** | **4008** | **798** | **1311** | **1899** |

No point reads `optional`: no definition here lists an alternative that names
no scheme. Readings worth knowing:

- Cloudsmith's one `none` is `GET /status/check/basic/`, whose own list is
  `[]`.
- DingConnect and GitLab declare schemes and give no operation a list, so
  every point is `unspecified`. Petstore's pet routes and its store inventory
  route name a scheme, and its store order and user routes are silent.
- GitHub's REST description and LearnWorlds' declare no scheme, so their
  points read `none`, as the rule says. LearnWorlds passes its credentials as
  `Authorization` and `Lw-Client` header parameters on every operation
  instead, so a `none` that comes from an undeclared scheme reports what the
  definition declares, not what the service needs.
- The three GraphQL cases read `unspecified` throughout, because the harness
  passes no `auth` build option.

Each value was also checked without apidef: the point's method and path, looked
up in its definition, give the operation's own `security` or else the
definition's, and the four-way reading of that list matches the golden for
every one of the 4008 points.

### Verification

- v1 `npm test` on 8.39.0 passes 23/23, strictly, with nothing skipped.
- Every changed file is an entity model golden or its twin, every changed line
  is an added `cr` line, and every point in every entity model now has exactly
  one.
- On go/v0.35.0, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 789 distinct goldens strictly with none skipped, so the Go port
  writes the same `cr` on every point of its 15 cases.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.35.0 requires what v0.34.1 did.
- `make port-diff` compares 15 cases and finds no difference, so both ports
  write the same `cr` and the same `info.credential`. The three GraphQL cases
  are dumped by the TypeScript port only, as expected.
- apidef's own Go golden tests at the released tree, `TestValidateGuide`,
  `TestValidateModel` and `TestValidateModelData`, pass against this corpus.
- `make comments`, `make deps`, both prose gates and the root `npm test` are
  clean.

## 2026-12-08 — apidef 8.40.0 and go/v0.36.0

The pins move from 8.39.0 to 8.40.0, and from go/v0.35.0 to go/v0.36.0: one
release on each side, shipped together from 519deadf, the merge of
voxgig/apidef#275, which carries the version bump. The release carries rulings
49 to 65:

| Area | Rulings | Issues |
|---|---|---|
| Names | 49 to 54 | voxgig/apidef#250, voxgig/apidef#245, voxgig/apidef#246 |
| Boundaries | 55 to 57 | voxgig/apidef#242, voxgig/apidef#244, voxgig/apidef#248 |
| Bodies | 58, 59, 63 | voxgig/apidef#263, voxgig/apidef#245, voxgig/apidef#247, voxgig/apidef#251 |
| Fields | 60 to 62, 64 | voxgig/apidef#264, voxgig/apidef#259, voxgig/apidef#236 |
| Leave switches | 65 | voxgig/apidef#243 |

voxgig/apidef#249 stays open.

### What moves

377 goldens change, each with its twin: 754 files, in 11 of the 18 cases. 17
guides change; 218 entity models change in place, 49 go and 93 arrive, so the
entity count rises from 934 to 978. No route is lost or gained: each of the
3244 routes in the 15 OpenAPI base guides is still there, and 392 of them
change entity. Elementdemo, foo, pokeapi, solar and the three GraphQL cases
regenerate byte for byte.

| Case | Entities | Renamed | Split | Merged | New | Gone | Routes moved | Ops changed | Guides | Models changed |
|---|---|---|---|---|---|---|---|---|---|---|
| cloudsmith | 84 → 84 | 1 | 25 | 3 | 3 | 3 | 37 | 0 | 2 | 37 |
| codatplatform | 16 → 16 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 3 |
| contentfulcma | 37 → 40 | 1 | 4 | 1 | 4 | 1 | 5 | 0 | 2 | 5 |
| dingconnect | 17 → 17 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 |
| github (OpenAPI) | 238 → 249 | 4 | 27 | 24 | 32 | 21 | 157 | 6 | 2 | 85 |
| gitlab | 229 → 250 | 10 | 28 | 15 | 45 | 24 | 166 | 11 | 2 | 64 |
| learnworlds | 27 → 29 | 0 | 2 | 1 | 2 | 0 | 5 | 0 | 2 | 8 |
| petstore | 4 → 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| shortcut | 28 → 32 | 0 | 4 | 0 | 4 | 0 | 4 | 0 | 2 | 8 |
| statuspage | 16 → 19 | 0 | 4 | 3 | 3 | 0 | 18 | 0 | 2 | 5 |
| taxonomy | 2 → 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| **all 18** | **934 → 978** | **16** | **94** | **47** | **93** | **49** | **392** | **17** | **17** | **218** |

Entities counts entity models. An entity is renamed when all its routes move
to one new name that takes no other route, split when its routes now land on
two or more entities, and merged when its routes come from two or more. Routes
moved counts the routes whose entity changes, and ops changed those whose
operation changes. New and Gone count entity models.

Of the 3244 routes, 534 change in their base guide: 392 move entity, 16 more
change operation, 3 change action alone, 5 gain a switched-off action, 9
change a parameter rename alone, 1 gains a transform, and 108 change only
their `# why` notes. Each route below is counted once, under the last ruling
that acted on it.

**Ruling 56, namespaced collections** (voxgig/apidef#244), moves 253 routes in
seven cases and makes 69 of the 93 new entities:

- GitHub's codespaces and Dependabot secrets, under `/orgs/{org}` and
  `/repos/{owner}/{repo}`, were `secret` with the action `codespaces` or
  `dependabot`. They are `codespace_secret` and `dependabot_secret`, and
  `/repos/{owner}/{repo}/pulls/comments` is `pull_comment`, where it was
  `comment` with `pulls`.
- Shortcut's four search routes are `search_epic`, `search_iteration`,
  `search_objective` and `search_story`, and Statuspage's 18 page access
  component and metric routes are `page_access_group_component`,
  `page_access_user_component` and `page_access_user_metric`.
- Cloudsmith's license and vulnerability policy evaluations, one entity
  `evaluation` with the policy as its action, are
  `license_policy_evaluation` and `vulnerability_policy_evaluation`.

**Ruling 54, shown names** (voxgig/apidef#246), moves 52 routes: 32 in GitLab,
17 in GitHub and 3 in Cloudsmith.

- Nine GitLab `api_entities_*` names drop `entities`, so
  `api_entities_snippet` is `api_snippet` and
  `api_entities_npm_package` is `api_npm_package`.
- GitHub's `custom_property`, `oidc_custom_sub`, `repository_subscription`
  and `content_traffic` are `property`, `oidc_sub`, `subscription` and
  `traffic`.
- Cloudsmith's `organization_team_member` is `team_member`.

**Ruling 57, all methods of a path on one entity** (voxgig/apidef#248), moves
42 routes, and 5 more gain an action switched off as `same-path`:

- GitHub's `POST` and `DELETE /repos/{owner}/{repo}/issues/{issue_number}/assignees`
  leave `issue`, where they were the action `assignee`, for `assignee`, the
  entity their `GET` lists.
- LearnWorlds' `PUT /v2/users/{id}/user-role` leaves `user_group` for
  `user_role`, as its update, with the action `user-role` switched off.
- GitLab's `DELETE /api/v4/groups/{id}/billable_members/{user_id}` joins
  `api_entities_member`, which its collection's `GET` reads, and the
  `billable_member` entity goes.

**Ruling 58, commands beneath a record's key** (voxgig/apidef#263, and the
command half of voxgig/apidef#245), moves 35 routes: 25 in Cloudsmith, 4 each in GitHub and GitLab, and 2 in Contentful.

- 24 of Cloudsmith's 26 `validate-upload/<format>/` routes leave their format
  upload entities and `owner` for `package`, each with the action
  `validate_upload_<format>`.
- GitLab's `POST /api/v4/projects/{id}/jobs/{job_id}/erase` is `job` with
  `erase`, and `POST /api/v4/geo/node_proxy/{id}/graphql` is `node_proxy`
  with `graphql`, where it was the entity `graphql`.
- Contentful's
  `POST /organizations/{organization_id}/app_instalations/{app_definition_id}/signed_request`
  is `app_instalation`, in the definition's own spelling, with
  `signed_request`.

The ruling's second half keeps two routes out of the entity they had been
folded into, because each answers a record declaring an `id` of its own:
GitLab's `POST /api/v4/projects/{id}/share` is
`api_entities_project_group_link`, which its `DELETE` joins by ruling 57's
majority, and GitHub's
`POST /repos/{owner}/{repo}/security-advisories/{ghsa_id}/forks` is
`security_advisory` with `fork`, where it was `repository_advisory`.

**Ruling 49, a trailing verb names the noun before it** (voxgig/apidef#250),
moves 5 routes. Cloudsmith's entitlement `disable/`, `enable/` and `reset/`
are `repository_token`, which holds their item route
`/entitlements/{owner}/{repo}/{identifier}/`, and two GitLab Conan
`.../authorize` routes are `file`. 64 more routes in eight cases change only
their notes, which now name the noun before the verb, as Petstore's
`/user/login` and `/user/logout` do.

**Ruling 50, nine more verb words** (voxgig/apidef#245), moves 2 routes. GitLab's
`POST /api/v4/groups/{id}/access_tokens/self/rotate` and its project twin were
entities named for their whole path; `rotate` is a verb, so they are `group`
and `project` with the action `access_token_self_rotate`. Two personal access
token `rotate` routes change only their notes.

**Ruling 59, a `GET` with no array named for its entity is a load**
(voxgig/apidef#247), changes 17 routes from list to load: 6
in GitHub and 11 in GitLab. GitHub's `GET /feeds`, `GET /meta` and
`GET /repos/{owner}/{repo}/stats/participation` answer one object. GitLab
declares `GET /api/v4/issues`, `GET /api/v4/projects/{id}/issues` and nine
more collection reads as one record, and the ruling follows the definition.
GitHub's `GET /repos/{owner}/{repo}/commits/{ref}/status` stays a list and
now reads `body.statuses`, the array named for `status`.

**Ruling 52, a `$ref` into another schema names nothing**
(voxgig/apidef#246), changes notes only. Codat's three `/data/custom` routes
drop a `path-over-wrapper` note naming
`CustomDataTypeRecords/definitions/customDataTypeRecord`. The pattern now
names `PushOperation/definitions/validation` as the component `validation`, so
the note on `GET /companies/{companyId}/sync/{datasetId}/validation` reads
`ValidationResult` as its wrapper; the route stays on `sync`.

Nine route changes follow from ruling 56 without a reason of their own:

- Eight GitHub `team` routes rename `org` to `org_id`: once ruling 56 moves
  the six organization role and security manager routes off `team`, to
  `organization_role_team` and `security_manager_team`, its routes share the
  ancestor `org`.
- Shortcut's `GET /api/v3/search/milestones` loses the action `milestones`:
  ruling 56 moves `search/objectives` to `search_objective`, so milestones is
  the one query list left on `objective`.

Eight of the 108 note-only changes are knock-ons too. Cloudsmith's two
`/metrics/entitlements` routes and Contentful's four `/users/me/access_tokens`
routes change only the `orig` in their notes, which follows the routes that
left their entity, and Codat's `POST /companies/{companyId}/data/all` and
GitLab's `POST /api/v4/groups/{id}/export` keep their action, whose note now
gives `verb-on-parent` as its reason where it gave the parameter's position.

**Rulings 60 to 62** move fields. Each removed field is accounted for:

- **Ruling 60**: 50 entities gain 2078 fields from a route that answers `201`
  with a schema and no `200`. Cloudsmith's 22 `<format>_package_upload`
  entities and `owner` gain 76 to 80 fields each from their upload creates,
  and GitLab's `approval` gains 20. GitHub's `codespace` drops `template`, a
  key only the response examples hold, now that its creates read the `201`
  schema rather than the example.
- **Ruling 61**: 13 fields leave 4 entities. LearnWorlds' `user_role` drops
  `email`, `username` and `user_role`, the envelope beside `body.user_role`;
  GitLab's NuGet `index` drops `resources` and `version`; DingConnect's
  `transfer_record` drops the five filter fields of its list body; and Codat's
  `supplemental_data_configuration` drops the three fields of its map values.
- **Ruling 59**: 10 fields leave 4 entities whose list read an inner array,
  such as GitLab's `api_entities_project_import_status`, which drops the five
  `failed_relations` fields and gains the import's own.
- 117 removed fields follow their routes to the entity those routes joined,
  and 38 arrive on 8 entities the same way. GitHub's dismissal `message`
  leaves the entity's fields and stays in the dismissal point's body fields,
  now that the route is `review` with the action `dismissals`.
- **Ruling 62**: 456 fields on 122 entities change `r`, 407 to optional and
  49 to required, and 131 entities change a per-operation override.

A review fix on the release branch, commit 187803e, settles requiredness per
operation: an operation requires a field only where all its declarations do,
and an override takes the type of a declaration that agrees with the
operation. It removes 51 `req: true` overrides from 15 entities and adds
nothing. 33 of them were in the 8.39.0 goldens, among them GitHub
`repository`'s 27 `list` overrides, and three entities change for that alone:
LearnWorlds' `coupon` and `user` and Statuspage's `postmortem`.

Rulings 51, 53, 55, 64 and 65 change no golden: no entity name moves by the
`-se` family or a two-letter literal, no guide holds a `deprecated-twin`
reason, every definition has whole paths, and no project guide sets a leave
switch. This corpus does not pin ruling 63's warnings.

Readings worth knowing:

- Ruling 54 keeps `api` in GitLab's names because every GitLab path begins
  with the literal `api`. It also splits one schema where its paths show
  different words: `API_Entities_Group` is `api_group` on five routes and
  `api_entities_group` on two, `API_Entities_Member` is
  `api_entities_member`, `api_member` and `member`, and GitLab's four issue
  link routes are `api_issue`.
- Ruling 59 leaves GitLab's `issue`, `debian_distribution`, `key` and
  `api_entities_member` with no list, since the definition declares each of
  their collection reads as one record, `GET /api/v4/groups/{id}/billable_members`
  among them. `commit` has no list either: its merge request commits read
  becomes a load, and ruling 56 moves `GET /api/v4/projects/{id}/repository/commits`
  to `repository_commit`, where it stays a list.
- Ruling 56 names a collection for the literal before it even when that
  literal repeats the entity's word: Contentful's `bulk_action_action`,
  GitLab's `container_registry_event_event` and LearnWorlds'
  `user_user_group`.
- A `201` or one-record answer can carry another record. GitHub's
  `pull_request_review`, the review request entity, gains 29 pull request
  fields from `POST .../requested_reviewers`, and GitLab's `key` gains 53
  user fields from `GET /api/v4/keys`.
- Ruling 58 sets the action but not the key's rename. GitLab's
  `POST /api/v4/projects/{id}/releases/{tag_name}/evidence` loses its
  `tag_name` to `id` rename, and GitHub's three
  `.../deliveries/{delivery_id}/attempts` routes keep `delivery_id`, while
  each item route renames its key to `id`.
- GitHub's `security_advisory` holds only the fork route, which answers a
  repository with `202`, and renames `ghsa_id` to `id`.
- GitLab's `POST /api/v4/projects/{id}/jobs/{job_id}/artifacts/keep` is now
  the plain create of `api_job`. Its action `artifacts_keep` came from sharing
  a selector with `erase`, which ruling 58 moves to `job`; ruling 58 does not
  take it, since `artifacts` is plural.
- GitHub's `property` reads `GET` and `PATCH /orgs/{org}/properties/schema`
  with the action `schema`, now that its name matches the literal
  `properties`.
- After the review fix, LearnWorlds' `user` create requires no `email` and
  Statuspage's `postmortem` update requires no `body_draft`, though
  `POST /v2/users` and `PUT .../postmortem` each require it. Another point of
  the same operation sends no such field and answers a record in which it is
  optional: `POST /v2/assessments/scores/{id}/review`, which answers an
  assessment response, and the `revert` action. Both points were on those
  operations in 8.39.0, so the rule alone moves them, and the model no longer
  records that the two routes need the field.

### Verification

- v1 `npm test` on 8.40.0 passes 23/23, strictly, with nothing skipped.
- The goldens the published 8.40.0 writes are byte for byte those of the
  reviewed head of voxgig/apidef#275, 187803e, whose tree the release commit
  519deadf carries unchanged.
- On go/v0.36.0, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 833 distinct goldens strictly with none skipped, so the Go port
  writes every changed golden of its 15 cases.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.36.0 requires what v0.35.0 did.
- The route, requiredness and field counts above were taken a second time
  from the guides and models alone, without apidef: the 3244 routes, the 534
  changed, the 456 `r` changes on 122 entities, the 131 entities whose
  overrides change, and the 2169 fields added on 59 kept entities and 142
  removed from 34.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- apidef's own Go golden tests at the released tree, `TestValidateGuide`,
  `TestValidateModel` and `TestValidateModelData`, pass against this corpus.
- `make comments`, `make deps`, both prose gates and the root `npm test` are
  clean.

## 2026-12-10 — apidef 9.0.0 and go/v0.37.0

The pins move from 8.40.0 to 9.0.0, and from go/v0.36.0 to go/v0.37.0: one
release on each side, shipped together from bf7b7534, the merge of
voxgig/apidef#278, which carries the version bump. The change itself is
voxgig/apidef#277.

### What moves

No golden changes, and the entity count stays at 978. The release changes how
the model describes security, and it is a major because the model no longer
declares `info.security`:

| Change | Reaches |
|---|---|
| `info.scheme`, each scheme a set names keyed by its declared name, and `info.requirement`, the sets the operations accept, replace `info.security`, its alternatives and its exchange | `main.kit.info` |
| The set holding the scheme apidef 8 described alone leads `info.requirement` | `main.kit.info` |
| An http scheme records its scheme word, and a declared client-credentials flow is its own scheme's exchange | `info.scheme` |
| A guide server may name a set of schemes, joined by `+` | a guide's `server` entries |

No golden holds `main.kit.info`: the corpus pins guides and entity models. No
guide here names a server scheme, and every final guide's `security` and
`server` blocks are empty. Nine of the 18 cases declare a scheme, two in
cloudsmith and petstore and one in each of the other seven, and each of their
models now carries `info.scheme` and `info.requirement` and no `info.security`.

### Verification

- v1 `npm test` on 9.0.0 passes 23/23, strictly, with nothing skipped, and
  rewrites all 1014 `.gen.aontu` twins without a byte changing.
- On go/v0.37.0, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 833 distinct goldens strictly with none skipped.
- `make port-diff` compares 15 cases and finds no difference, so both ports
  write the same `info.scheme` and `info.requirement` for every case. The
  three GraphQL cases are dumped by the TypeScript port only, as expected.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.37.0 requires what v0.36.0 did.

## 2026-12-11 — apidef 10.0.0 and go/v0.38.0

The pins move from 9.0.0 to 10.0.0, and from go/v0.37.0 to go/v0.38.0: one
release on each side, shipped together from 82aef484, the release commit that
follows voxgig/apidef#282, which carries the change.

### What moves

640 entity goldens change, in 12 of the 18 cases, and nothing outside an
entity's `relations` block moves. No golden is added or removed, so the entity
count stays at 978. The release is a major because each link of
`relations.ancestors` is now a record, `{ kind, via?, entity }`, where it was
the other entity's path alone. A golden can sit in more than one row:

| Change | Goldens |
|---|---|
| Each link is written as a record, so `relations` is a block. A link 9.0.0 wrote as a bare path is a link of kind `param` | 616 with a link, 78 of them with their first |
| Only that: the same `param` links, nothing added | 220 |
| Links of the four new kinds: 407 `segment`, 86 `field`, 5 `body` and 2 `query` links | 275 |
| `relations.area`, the area every path of the entity shares, which `main.kit.area` holds | 169, 23 of them with no link |
| The same `param` ancestors in other chains: a chain repeated once per path is written once (37), or a chain now also holds a `segment` link (22) | 59 |
| A `param` link read from a path segment after the entity's own segment is gone, as `tag` from github's `release` for `/repos/{owner}/{repo}/releases/tags/{tag}` | 20 |

By case: gitlab 230, github 229, cloudsmith 72, contentfulcma 37, learnworlds
20, shortcut 19, statuspage 18, codatplatform 10, elementdemo 2, and one each
in petstore, solar and taxonomy. In 19 of the last row's goldens the entity
loses that ancestor outright; github's `event` keeps all three of its
ancestors and loses `org` from its `user` chain (`/users/{username}/events/orgs/{org}`).

The checks of the model that read each link as a name, `compact-model-attributes`
in `test/main.test.ts` and the model-case check in `go/validate_test.go`, now
read the record: its `kind` is one of the five, its `entity` names another
entity, and an entity's `area` names an area of `main.kit.area`.

### Verification

- v1 `npm run test-update` rewrote the goldens and their `.gen.aontu` twins,
  and v1 `npm test` on 10.0.0 then passes 23/23, strictly, with nothing
  skipped.
- On go/v0.38.0, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 833 distinct goldens strictly with none skipped.
- `make port-diff` compares 15 cases and finds no difference, so both ports
  write the same links and areas for every case. The three GraphQL cases are
  dumped by the TypeScript port only, as expected.
- The lockfile moves only apidef. `v1/go/go.mod` moves only the apidef module,
  whose v0.38.0 requires what v0.37.0 did.

## 2026-12-23 — apidef 11.0.0 and go/v0.39.0

The pins move from 10.0.0 to 11.0.0, and from go/v0.38.0 to go/v0.39.0.
10.1.0 lies between them on npm; it had no Go twin and was never pinned here.
11.0.0 is a major because the arguments of an operation take the names the
definition declares (voxgig/apidef#279).

### What moves

222 entity goldens change, in 11 of the 18 cases, with the guides of codat,
github and gitlab. No golden is added or removed, so the entity count stays at
978. A golden can sit in more than one row:

| Change | Goldens |
|---|---|
| A query or header argument keeps its declared name, as `pageSize` for what 10.0.0 wrote as `page_size`: 318 query and 149 header arguments (voxgig/apidef#279) | 125 |
| The 92 `exist` lists that name one of those arguments follow it, 51 of them in a new order, since a list is sorted by name | 33, all among the 125 |
| `nb: true` on each of the 189 points whose operation declares no request body, of the 4,008 points in all (voxgig/apidef#287) | 108 |
| An answer that is one record holding a list of plain values is a `load` of the record, where 10.0.0 read it as a `list` of the values: codat's `/profile`, github's OIDC subject customization, and gitlab's token associations and namespace check (voxgig/apidef#283) | 4 |
| A union's answer gives the entity the fields of each record it allows: github's `codespace`, `interaction_limit`, `repository_rule_detailed` and `user` (voxgig/apidef#281) | 4 |
| A server the operation declares for itself is on its point as `sv`: github uploads a release asset to its own host (voxgig/apidef#289) | 1 |

By case: gitlab 71, github 46, learnworlds 29, contentfulcma 20, dingconnect
17, cloudsmith 12, shortcut 11, codatplatform 9, statuspage 4, taxonomy 2 and
petstore 1.

Each changed file was read as data, before and after, with its points matched
by method and route: every difference is in one of the rows above. Two of them
reach past the point. gitlab's `api_personal_access_token` had no fields and
now has the ten of the record its route answers, `user_id` among them, which
makes `user` its ancestor by a field. github's `user` keeps its 45 fields.
`load` now requires what both of its records require: 18 fields lose the mark
that made them optional there and 13 gain one that makes them required. Nine
fields allow null, as the records say.

### Verification

- v1 `npm run test-update` rewrote the goldens and their `.gen.aontu` twins,
  and v1 `npm test` on 11.0.0 then passes 23/23, strictly, with nothing
  skipped. Before the rewrite it failed in 11 model cases and 3 guide cases,
  and go on v0.39.0 failed in the same definitions.
- On go/v0.39.0, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 833 distinct goldens strictly with none skipped.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- apidef 11 reads a definition through `@tabnas/openapi`, a new peer, so the
  lockfile gains it at 0.1.1 and moves the parser packages it needs:
  `@tabnas/expr` to 0.6.4, `@tabnas/parser` to 0.12.22 and `@tabnas/yaml` to
  0.5.34. aontu keeps the `@tabnas/expr` 0.5.10 it pins, nested.
  `v1/go/go.mod` moves only the apidef module.

## 2026-12-26 — apidef 11.1.0 and go/v0.40.0

The pins move from 11.0.0 to 11.1.0, and from go/v0.39.0 to go/v0.40.0. A
field's `op` map now also names each operation whose request takes the field as
another type than the record holds (voxgig/apidef#291). 11.0.0 wrote an entry
only where the operation requires the field differently from the record, so
everywhere else the type of the request was lost.

### What moves

53 entity goldens change, in 7 of the 18 cases, and no guide does. No golden is
added or removed, and nothing in one is changed or taken away: 194 entries are
added, 89 for a create, 95 for an update and 10 for a patch. By what the record
holds and what the request takes:

| The record holds | The request takes | Entries |
|---|---|---|
| a string | a boolean | 62 |
| a value or null | the same, but no null | 48 |
| a string | an integer | 30 |
| an object | a string | 13 |
| a string | a list | 9 |
| an object | a boolean | 8 |
| an object | a list | 6 |
| a value, never null | the same, or null | 5 |
| a number | an integer | 4 |
| a list | an object | 3 |
| any value | an object | 2 |
| a string | an object | 2 |
| an object | any value | 1 |
| an integer | a string | 1 |

By case: gitlab 113 entries in 19 goldens, github 59 in 22, learnworlds 8 in 4,
statuspage 6 in 3, shortcut 4 in 3, codatplatform 3 in 1 and cloudsmith 1 in 1.

The first and the third row are gitlab's alone. Its definition answers a flag
or a count as a string that a request sends as a boolean or an integer:
`admin_cluster.managed` is a string in the record and a boolean in the update.
35 of the 48 in the second row are github's.

Each changed file was read as data, before and after: with the added entries
taken out, all 53 equal the goldens of 11.0.0.

### Verification

- v1 `npm run test-update` rewrote the goldens and their `.gen.aontu` twins,
  and v1 `npm test` on 11.1.0 then passes 23/23, strictly, with nothing
  skipped. Before the rewrite it failed on these 53 goldens alone, and go on
  v0.40.0 failed in the same 7 definitions.
- On go/v0.40.0, `go vet ./...` is clean and `go test -count=1 ./...` passes,
  comparing 833 distinct goldens strictly with none skipped.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- `v1/package-lock.json` and `v1/go/go.mod` move only the apidef entries.

## 2026-12-26 — apidef 11.1.1 and go/v0.40.1

The pins move from 11.1.0 to 11.1.1, and from go/v0.40.0 to go/v0.40.1. No
golden changes. The release lets a project set keys of its own on an entity
that has an ancestor (voxgig/apidef#293). It changes a rule of the published
model schema, which a project's own sources are read with, and nothing apidef
writes.

### Verification

- v1 `npm test` on 11.1.1 passes 23/23, strictly, with nothing skipped.
- On go/v0.40.1, `go vet ./...` is clean and `go test ./...` passes.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- `v1/package-lock.json` and `v1/go/go.mod` move only the apidef entries.

## 2026-12-26 — apidef 11.2.0 and go/v0.41.0

The pins move from 11.1.1 to 11.2.0, and from go/v0.40.1 to go/v0.41.0. No
golden changes. The release adds a guide key, `require`, that says once which
operations of a definition need a credential (voxgig/apidef#276). No guide here
sets it.

### Verification

- v1 `npm test` on 11.2.0 passes 23/23, strictly, with nothing skipped.
- On go/v0.41.0, `go vet ./...` is clean and `go test ./...` passes.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- `v1/package-lock.json` and `v1/go/go.mod` move only the apidef entries.

## 2026-12-26 — apidef 11.3.0 and go/v0.42.0

The pins move from 11.2.0 to 11.3.0, and from go/v0.41.0 to go/v0.42.0. The
release names two more parts of a page, how many pages there are (`pages`) and
how many records one holds (`size`), and takes a `next` that is an object with
an `href` or a `url` for the link to the next page (voxgig/sdkgen#936).

28 entity goldens and 6 guides change, each with its `.gen.aontu` twin, in 3
definitions. All that changes is an entry added to a list's
`transform: page`:

| Definition | `pages` | `size` | `next` | Lists | Entity goldens |
|---|---|---|---|---|---|
| learnworlds | `body.meta.totalPages` | `body.meta.itemsPerPage` | | 28 | 20 |
| codatplatform | | `body.pageSize` | `body._links.next`, on 5 lists | 7 | 6 |
| taxonomy | | `body.pageSize` | | 3 | 2 |

No line is removed and no other line is added.

### Verification

- v1 `npm test` on 11.3.0 passes 23/23, strictly, with nothing skipped.
- On go/v0.42.0, `go vet ./...` is clean and `go test ./...` passes.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- `v1/package-lock.json` and `v1/go/go.mod` move only the apidef entries.

## 2026-12-29 — apidef 11.4.0 and go/v0.43.0

The pins move from 11.3.0 to 11.4.0, and from go/v0.42.0 to go/v0.43.0. The
release says which fields each endpoint's own request body requires
(voxgig/apidef#298). A point that lists the names of its JSON body in `bf` now
lists the required ones in `br`, or `br: false` where the body requires none. A
field of a form or multipart body that the form requires has `required: true`.

405 entity goldens change, each with its `.gen.aontu` twin, in 13 definitions:

| Definition | Entity goldens | `br` with names | `br: false` | Form fields |
|---|---|---|---|---|
| gitlab | 131 | 317 | 88 | 24 |
| github | 134 | 193 | 102 | |
| cloudsmith | 65 | 117 | 40 | |
| statuspage | 18 | 14 | 36 | 1 |
| shortcut | 21 | 27 | 18 | 1 |
| learnworlds | 12 | 17 | 8 | |
| codatplatform | 9 | 4 | 9 | |
| petstore | 3 | 4 | 3 | |
| elementdemo | 2 | 4 | 2 | |
| dingconnect | 5 | 5 | | |
| solar | 2 | 4 | 1 | |
| foo | 2 | | 4 | |
| taxonomy | 1 | 1 | 1 | |

No line is removed, no other line is added, and no guide changes.

### Verification

- v1 `npm test` on 11.4.0 passes 23/23, strictly, with nothing skipped.
- On go/v0.43.0, `go vet ./...` is clean and `go test ./...` passes.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- `v1/package-lock.json` and `v1/go/go.mod` move only the apidef entries.

## 2026-12-29 — apidef 11.4.1

The npm pin moves from 11.4.0 to 11.4.1. The Go module does not read GraphQL and
stays at go/v0.43.0. The release corrects the documents and variables of GraphQL
operations that a server refuses (voxgig/apidef#300): a type without an `id`, a
union or a list of texts is no longer asked for `{ id }`, a list of input objects
goes out under its own name, and an argument keeps the default its schema gives.

27 entity goldens change, each with its `.gen.aontu` twin, in the three GraphQL
definitions:

| Definition | Entity goldens | Documents | Variables under their own name |
|---|---|---|---|
| github-2026.08 | 9 | 12 | |
| linear-2026.08 | 4 | 4 | 2 |
| shopifystorefront-2026.04 | 14 | 15 | 7 |

The `type` of Linear's `ssoUrlFromEmail`, whose schema gives it a default, is no
longer required: `r: false`, and its name leaves `select.exist`. No guide changes.

### Verification

- v1 `npm test` on 11.4.1 passes 23/23, strictly, with nothing skipped.
- `go vet ./...` is clean and `go test ./...` passes; no Go file changes.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- `v1/package-lock.json` moves only the apidef entry.

## 2026-12-30 — apidef 11.5.0 and go/v0.44.0

The npm pin moves from 11.4.1 to 11.5.0, and the Go pin from go/v0.43.0 to
go/v0.44.0. A call names its endpoint by the action and the arguments it gives,
so where two endpoints of one operation asked for the same, a call reached the
first of them alone. The release gives each of the others an action of its own
words (voxgig/apidef#303).

10 entity goldens change, each with its `.gen.aontu` twin. 12 endpoints gain an
action or change the one they had:

| Definition | Operation | Endpoint | Action before | Now |
|---|---|---|---|---|
| github-1.1.4 | `full_repository.update` | `PUT /repos/{owner}/{repo}/import` | `import` | `put_import` |
| github-1.1.4 | `marketplace_purchase.load` | `GET /marketplace_listing/stubbed/accounts/{account_id}` | `account` | `stubbed_account` |
| gitlab-v4 | `conan.load` | `GET …/conan/v2/conans/…/search` | `search` | `v2_search` |
| gitlab-v4 | `file.update` | `PUT …/conan/v2/conans/…/files/{file_name}/authorize` | `authorize` | `v2_conans_revisions_authorize` |
| gitlab-v4 | `import.create` | `POST /api/v4/projects/import/authorize` | `authorize` | `projects_authorize` |
| linear-2026.08 | `issue.list` | `issueSearch` | | `search` |
| linear-2026.08 | `issue.load` | `attachmentIssue` | | `attachment` |
| linear-2026.08 | `release.list` | `releaseSearch` | | `search` |
| linear-2026.08 | `team.list` | `administrableTeams` | | `administrable` |
| linear-2026.08 | `team.list` | `archivedTeams` | | `archived` |
| shopifystorefront-2026.04 | `product.list` | `productRecommendations` | | `recommendations` |
| shopifystorefront-2026.04 | `string.list` | `productTypes` | | `product_types` |

The endpoints of an operation are in another order where one of them gained an
action, and the document of such a GraphQL field has the action in its name. No
guide changes.

### Verification

- v1 `npm test` on 11.5.0 passes 23/23, strictly, with nothing skipped.
- On go/v0.44.0, `go vet ./...` is clean and `go test ./...` passes.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- `v1/package-lock.json` and `v1/go/go.mod` move only the apidef entries.

## 2026-12-30 — apidef 11.6.0

The npm pin moves from 11.5.0 to 11.6.0. The Go pin stays at go/v0.44.0, since
only the TypeScript port reads GraphQL. The model of a GraphQL API now says what
the input object of a request holds (voxgig/apidef#302), and a list of texts or
numbers is a list (voxgig/apidef#305).

154 entity goldens change, each with its `.gen.aontu` twin, all of them in the
three GraphQL models:

| Definition | Goldens | Fields | Endpoints with `bf` | with names in `br` |
|---|---|---|---|---|
| github-2026.08 | 59 of 65 | 1,055 → 1,232 | 214 of 244 | 206 |
| linear-2026.08 | 76 of 86 | 1,400 → 1,619 | 135 of 456 | 74 |
| shopifystorefront-2026.04 | 19 of 24 | 140 → 163 | 13 of 68 | 7 |

- An endpoint whose input object is the whole request names the fields of that
  object in `bf`, and the ones it requires in `br`.
- An entity gains the fields that only its `create` or `update` sends, such as
  `teamId` of Linear's `issue`.
- Every other input object, such as the `filter` of a list, is an argument of its
  endpoint, of the type `$OBJECT`.
- A field or an argument that the schema declares as a list is `$ARRAY`. It had the
  type of one item.

No document, action name or guide changes. The endpoints of Shopify's
`cart.update` are in another order; each has an action of its own.

### Verification

- v1 `npm test` on 11.6.0 passes 23/23, strictly, with nothing skipped.
- `go vet ./...` is clean and `go test ./...` passes; no Go file changes.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- `v1/package-lock.json` moves only the apidef entry.

## 2026-12-30 — apidef 11.6.1 and go/v0.44.1

The pins move from 11.6.0 to 11.6.1, and from go/v0.44.0 to go/v0.44.1. The
release changes which field an `update` step of a flow writes its mark into
(voxgig/apidef#307): a free text that the endpoint's body takes, and that every
route of the step takes and gives back.

No golden changes. The corpus pins guides and entity models, and holds no flows.

### Verification

- v1 `npm test` on 11.6.1 passes 23/23, strictly, with nothing skipped.
- On go/v0.44.1, `go vet ./...` is clean and `go test ./...` passes.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- `v1/package-lock.json` and `v1/go/go.mod` move only the apidef entries.

## 2026-12-30 — apidef 11.7.0 and go/v0.45.0

The pins move from 11.6.1 to 11.7.0, and from go/v0.44.1 to go/v0.45.0. The
release changes four things:

- A method named after a dot, as in Slack's `/files.delete`, is an action
  (voxgig/apidef#310).
- A blank tag is skipped (voxgig/apidef#311).
- Large definitions build, and build faster (voxgig/apidef#312).
- An untagged union that several parents share counts at its least depth in
  both ports (voxgig/apidef#313).

No golden changes. LearnWorlds has blank tags, and GitLab has paths that end in a
file name such as `config.json`; both read as before. No `depth` in the goldens
moves.

### Verification

- v1 `npm test` on 11.7.0 passes 23/23, strictly, with nothing skipped.
- On go/v0.45.0, `go vet ./...` is clean and `go test ./...` passes.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- `v1/package-lock.json` and `v1/go/go.mod` move only the apidef entries.

## 2026-12-30 — apidef 11.8.0 and go/v0.46.0

The pins move from 11.7.0 to 11.8.0, and from go/v0.45.0 to go/v0.46.0. The
release changes these things:

- A path's second method for an operation has a call of its own
  (voxgig/apidef#314).
- A property that refers to a record is not taken for the answer that holds it
  (voxgig/apidef#316).
- A form field records the style `deepObject` (voxgig/apidef#318).
- Schemas that refer to each other in a circle are read whole, in any order of
  the paths (voxgig/apidef#319 and voxgig/apidef#321).
- The Go port builds a schema composed of itself, and reads a search at the top
  of an API as the TypeScript port does (voxgig/apidef#322 and
  voxgig/apidef#323).

No golden changes. Codat's platform API and Shortcut hold such circles, and both
read as before. No definition here declares `deepObject`.

### Verification

- v1 `npm test` on 11.8.0 passes 23/23, strictly, with nothing skipped.
- On go/v0.46.0, `go vet ./...` is clean and `go test ./...` passes.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- `v1/package-lock.json` and `v1/go/go.mod` move only the apidef entries.

## 2026-12-30 — apidef 11.9.0 and go/v0.47.0

The pins move from 11.8.0 to 11.9.0, and from go/v0.46.0 to go/v0.47.0. The
release changes these things:

- A link to a file in what an operation answers is recorded, and switched off
  where the definition says too little about it (voxgig/apidef#325).
- One record is read with the properties it inherits (voxgig/apidef#326).
- A list that a definition describes, composes or lets be `null` is a list
  (voxgig/apidef#327).
- What an answer says about its request is not read as the record, and keeps no
  record in its envelope (voxgig/apidef#328, voxgig/apidef#329 and
  voxgig/apidef#330).
- Of two routes that differ only in a format, the second is an action
  (voxgig/apidef#331).
- A version without a `v` names no entity (voxgig/apidef#332).
- An empty requirement without a scheme asks for no credential
  (voxgig/apidef#333).
- A record with an id of its own is read whole (voxgig/apidef#334).

The goldens of three definitions change:

- Cloudsmith's three upload endpoints record the `upload_url` they answer, one
  of them switched off.
- GitHub's workflow artifact records its `archive_download_url`, and twelve
  other links to files are written switched off. A repository's stargazers, one
  of two lists, are a `list` and no longer a `load`.
- LearnWorlds' `GET /v2/users/{id}/seats`, a list or `null`, is a `list` and no
  longer a `load`. The role of a user is read with the user's `id` beside it, and
  no longer as its `user_role` alone.

### Verification

- v1 `npm test` on 11.9.0 passes 23/23, strictly, with nothing skipped.
- On go/v0.47.0, `go vet ./...` is clean and `go test ./...` passes.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- `v1/package-lock.json` and `v1/go/go.mod` move only the apidef entries.

## 2026-12-30 — apidef 11.10.0 and go/v0.48.0

The pins move from 11.9.0 to 11.10.0, and from go/v0.47.0 to go/v0.48.0. The
release changes these things:

- An array that doesn't say what it holds is a page's records, and a list whose
  answer is one record or a page of names is a `load` (voxgig/apidef#335).
- Of several arrays in one answer, the one that the route names is read
  (voxgig/apidef#336).
- A page is a list whatever else it states about itself (voxgig/apidef#337).
- `transform.page` names the place of the next page for more APIs, and the
  parameters that ask for a page (voxgig/apidef#339).
- A guide can state what no answer says of a link to a file
  (voxgig/apidef#340).
- A read of one record reports the values that it leaves out, and a view is read
  whole (voxgig/apidef#341).

One read changes in these definitions. Codat's `GET
/companies/{companyId}/dataStatus` gives its whole answer, one entry for each
kind of data, where it gave the entry under `company` alone.

The other changes are names of paging parameters, in nine definitions:

- 444 lists name their page size, as `param.limit`: GitHub 261, GitLab 98,
  Cloudsmith 45, Statuspage 15, LearnWorlds 9, Codat 6, Shortcut 6, Taxonomy 3
  and DingConnect 1.
- Five of Shortcut's lists name `next` as the parameter that takes a cursor.
- Statuspage's `GET /pages/{page_id}/subscribers` starts at page zero, as its
  `page` parameter's default says.

### Verification

- v1 `npm test` on 11.10.0 passes 23/23, strictly, with nothing skipped.
- On go/v0.48.0, `go vet ./...` is clean and `go test ./...` passes.
- `make port-diff` compares 15 cases and finds no difference. The three
  GraphQL cases are dumped by the TypeScript port only, as expected.
- `v1/package-lock.json` and `v1/go/go.mod` move only the apidef entries.
