/* Copyright (c) 2025 Voxgig Ltd, MIT License */

import * as Fs from 'node:fs'
import Path from 'node:path'
import { test, describe } from 'node:test'

import assert from 'node:assert'

import { ApiDef, formatJSONIC } from '@voxgig/apidef'

import { each } from 'jostraca'

import {
  makefs,
  Diff,
} from '../..'


import {
  main
} from '..'

import {
  graphqlCapable
} from './capability'



type FST = typeof Fs


type Case = {
  name: string
  version: string
  spec: string
  format: string

  // GraphQL cases only. A schema declares neither a deployment URL nor an
  // HTTP auth scheme, so the endpoint has to be supplied out of band; it is
  // never called, but apidef requires servers[0].url to exist.
  endpoint?: string
}


// A GraphQL case is identified by its spec slug, which is also what the def
// file extension follows.
function isGraphql(c: Case) {
  return 'graphql' === c.spec
}


const GRAPHQL_CAPABLE = graphqlCapable()


const TOP_FOLDER = Path.join(__dirname, '..')
const DEF_FOLDER = Path.join(TOP_FOLDER, '..', 'def')
const UPDATE_SNAPSHOTS = process.env.UPDATE_SNAPSHOTS === '1'


const allCases: Case[] = [
  { name: 'solar', version: '1.0.0', spec: 'openapi-3.0.0', format: 'yaml' },
  { name: 'petstore', version: '1.0.7', spec: 'swagger-2.0', format: 'json' },
  { name: 'taxonomy', version: '1.0.0', spec: 'openapi-3.1.0', format: 'yaml' },
  { name: 'foo', version: '1.0.0', spec: 'openapi-3.1.0', format: 'yaml' },

  { name: 'elementdemo', version: '1.0.0', spec: 'openapi-3.0.0', format: 'yaml' },

  { name: 'learnworlds', version: '2', spec: 'openapi-3.1.0', format: 'yaml' },
  { name: 'statuspage', version: '1.0.0', spec: 'openapi-3.0.0', format: 'json' },
  { name: 'contentfulcma', version: '1.0.0', spec: 'openapi-3.0.0', format: 'yaml' },

  { name: 'cloudsmith', version: 'v1', spec: 'swagger-2.0', format: 'json' },
  { name: 'pokeapi', version: '20220523', spec: 'openapi-3.0.0', format: 'yaml' },
  { name: 'dingconnect', version: 'v1', spec: 'swagger-2.0', format: 'json' },
  { name: 'codatplatform', version: '3.0.0', spec: 'openapi-3.1.0', format: 'yaml' },
  { name: 'shortcut', version: 'v3', spec: 'openapi-3.0.0', format: 'json' },

  { name: 'github', version: '1.1.4', spec: 'openapi-3.0.3', format: 'yaml' },
  { name: 'gitlab', version: 'v4', spec: 'swagger-2.0', format: 'yaml' },

  // GraphQL. Real schemas, same treatment: classified into entities and ops,
  // compared against goldens.
  {
    name: 'linear', version: '2026.08', spec: 'graphql', format: 'graphql',
    endpoint: 'https://api.linear.app/graphql',
  },

  {
    name: 'github', version: '2026.08', spec: 'graphql', format: 'graphql',
    endpoint: 'https://api.github.com/graphql',
  },

  // Shopify's Storefront API, supplied as INTROSPECTION JSON rather than
  // SDL — the only case exercising that parser branch. Its query root is
  // named QueryRoot, not Query, which a schema-literal reading would miss.
  {
    name: 'shopifystorefront', version: '2026.04', spec: 'graphql',
    format: 'json',
    endpoint: 'https://example.myshopify.com/api/2026-04/graphql.json',
  },
]

let cases = allCases

if (!GRAPHQL_CAPABLE) {
  const skipped = cases.filter(isGraphql).map(c => c.name)
  if (0 < skipped.length) {
    console.log('SKIPPING GRAPHQL CASES (installed @voxgig/apidef predates' +
      ' GraphQL ingestion): ' + skipped.join(', '))
  }
  cases = cases.filter(c => !isGraphql(c))
}

const caseSelector = (process.env.TEST_CASE ?? '').split(',')

if (0 < caseSelector.length) {
  cases = cases.filter(c => 0 < caseSelector.filter(cs => c.name.includes(cs)).length)
}


describe('main', () => {

  test('happy', async () => {
    assert.equal(main(), 'main')
  })


  test('def-layout', async () => {
    const definitions = new Set(allCases.map(c => fullname(c) + '.' + c.format))
    const strays = Fs.readdirSync(Path.join(TOP_FOLDER, '..', 'def')).filter(file =>
      !definitions.has(file.replace(/\.full\.json$/, '')) && 'potentials.txt' !== file)
    assert.deepEqual(strays, [], 'def/ holds only definitions and their full.json twins')
  })


  test('compact-model-attributes', async () => {
    const selected = cases.filter(c =>
      ['solar', 'petstore', 'taxonomy', 'foo', 'linear', 'shopifystorefront'].includes(c.name))
    const { fs } = prepfs(selected)
    let fieldCount = 0
    const stepFields = new Set<string>()
    for (const c of selected) {
      await prepCaseGuide(c, fs)
      const build = await makeBuild(c, fs)
      const result = await runBuild(c, build, {
        parse: true, guide: true, transformers: true, builders: true, generate: true,
      })
      assert.ok(result.ok, fullname(c) + ': build failed')
      for (const flow of Object.values(result.apimodel.main.kit.flow) as any[]) {
        for (const step of flow.step ?? []) {
          Object.keys(step).forEach(key => stepFields.add(key))
          assert.equal(typeof step.o, 'string')
          for (const key of ['active', 'op', 'input', 'match', 'data', 'spec', 'valid']) {
            assert.ok(!(key in step), fullname(c) + ': legacy flow-step attribute ' + key)
          }
          for (const key of ['i', 'm', 'd']) {
            if (key in step) assert.ok(step[key] && typeof step[key] === 'object' &&
              !Array.isArray(step[key]), fullname(c) + ': invalid step ' + key)
          }
          for (const key of ['s', 'v']) {
            if (key in step) assert.ok(Array.isArray(step[key]), fullname(c) + ': invalid step ' + key)
          }
        }
      }
      for (const entity of Object.values(result.apimodel.main.kit.entity) as any[]) {
        for (const chain of entity.relations?.ancestors ?? []) {
          for (const link of chain) {
            assert.ok(['param', 'segment', 'query', 'body', 'field'].includes(link.kind),
              fullname(c) + ': unknown link kind ' + link.kind)
            assert.notEqual(link.entity, entity.name, fullname(c) + ': self ancestor')
            assert.ok(Object.prototype.hasOwnProperty.call(result.apimodel.main.kit.entity, link.entity),
              fullname(c) + ': missing ancestor entity ' + link.entity)
          }
        }
        const area = entity.relations?.area
        if (null != area) {
          assert.ok(Object.prototype.hasOwnProperty.call(result.apimodel.main.kit.area ?? {}, area),
            fullname(c) + ': missing area ' + area)
        }
        for (const operation of Object.values(entity.op ?? {}) as any[]) {
          for (const point of operation.points ?? []) {
            assert.equal(typeof point.m, 'string')
            assert.equal(typeof point.o, 'string')
            for (const key of ['active', 'kind', 'method', 'orig', 'segments', 'args',
              'select', 'rename', 'transform', 'contract', 'live', 'graphql']) {
              assert.ok(!(key in point), fullname(c) + ': legacy point attribute ' + key)
            }
            for (const [kind, args] of Object.entries(point.g ?? {}) as [string, any[]][]) {
              assert.ok(Array.isArray(args), fullname(c) + ': arguments must be a list')
              for (const arg of args) {
                assert.equal(arg.k, kind === 'params' ? 'param' : kind)
                assert.equal(typeof arg.n, 'string')
                assert.equal(typeof arg.r, 'boolean')
                assert.ok(arg.t != null)
                for (const key of ['active', 'kind', 'name', 'orig', 'reqd', 'type', 'example']) {
                  assert.ok(!(key in arg), fullname(c) + ': legacy argument attribute ' + key)
                }
              }
            }
          }
        }
        assert.ok(entity.fields != null && typeof entity.fields === 'object' &&
          !Array.isArray(entity.fields), fullname(c) + ': fields must be a map')
        for (const [name, field] of Object.entries(entity.fields) as [string, any][]) {
          assert.equal(field.n, name)
          assert.equal(typeof field.h, 'string')
          fieldCount++
          assert.equal(typeof field.n, 'string')
          assert.equal(typeof field.r, 'boolean')
          assert.ok(field.t != null)
          for (const key of ['name', 'req', 'type', 'active', 'short',
            'readOnly', 'writeOnly', 'deprecated', 'format']) {
            assert.ok(!(key in field), fullname(c) + ': legacy field attribute ' + key)
          }
        }
      }
    }
    if (selected.length) {
      assert.ok(fieldCount > 0)
      for (const key of ['o', 'i', 'm', 'd', 's', 'v']) {
        assert.ok(stepFields.has(key), 'corpus must exercise flow-step attribute ' + key)
      }
    }
  })


  test('guide-case', async () => {
    const { fs, vol } = prepfs(cases)

    const fails: any[] = []
    const testmetrics = {
      todo: 0
    }

    for (let c of cases) {
      try {
        await prepCaseGuide(c, fs)

        const build = await makeBuild(c, fs)


        const bres = await runBuild(c, build, {
          parse: true,
          guide: true,
          transformers: false,
          builders: false,
          generate: false,
        })

        if (!bres?.ok) {
          fails.push('BUILD FAIL: ' + fullname(c) + ' build not ok')
        }
        else {
          validateGuide(c, fails, bres, fs, vol, testmetrics)
        }
      }
      catch (err: any) {
        fails.push('BUILD ERROR: ' + fullname(c) + ' ' + (err?.message || err))
      }
    }

    console.log('TOTAL TODOS: ' + testmetrics.todo)

    if (0 < fails.length) {
      assert.fail(fails.join('\n---\n'))
    }

  })


  test('model-case', async () => {

    const { fs, vol } = prepfs(cases)

    const fails: any[] = []
    const testmetrics = {
      todo: 0
    }

    for (let c of cases) {
      try {

        await prepCaseGuide(c, fs)

        const build = await makeBuild(c, fs)
        const bres = await runBuild(c, build, {
          parse: true,
          guide: true,
          transformers: true,
          builders: true,
          generate: true,
        })


        if (!bres?.ok) {
          fails.push('BUILD FAIL: ' + fullname(c) + ' build not ok')
        }
        else {
          dumpModel(c, bres.apimodel)
          validateGuide(c, fails, bres, fs, vol, testmetrics)
          validateModel(c, fails, bres, fs, vol, testmetrics)
        }
      }
      catch (err: any) {
        fails.push('BUILD ERROR: ' + fullname(c) + ' ' + (err?.message || err))
      }
    }

    console.log('TOTAL TODOS: ' + testmetrics.todo)

    if (0 < fails.length) {
      assert.fail(fails.join('\n---\n'))
    }

  })


})


// With DUMP_MODEL set to a folder, each case's API model is written there as
// JSON, for scripts/port-diff.js to compare with the Go port's.
function dumpModel(c: Case, apimodel: any) {
  const dir = process.env.DUMP_MODEL
  if (null == dir || '' === dir) {
    return
  }
  Fs.mkdirSync(dir, { recursive: true })
  Fs.writeFileSync(Path.join(dir, fullname(c) + '.ts.json'), JSON.stringify(apimodel, null, 1))
}


function readModelSource(volJSON: any, dir: string, stem: string): string {
  for (const ext of ['aontu', 'aon']) {
    const src = volJSON[`${dir}/${stem}.${ext}`]
    if (null != src) { return String(src).trim() }
  }
  throw new Error(
    `apidef wrote no model source for ${dir}/${stem}: ` +
    `tried .aontu and .aon; found: ` +
    Object.keys(volJSON).filter((k: string) => k.startsWith(dir + '/')).join(', ')
  )
}


function fullname(c: Case) {
  return `${c.name}-${c.version}-${c.spec}`
}


function prepfs(cases: Case[]) {
  const vol = {
    'model': {
      'guide': {

      }

    }
  }

  const ufs = makefs(vol)

  // apidef's debug mode writes <def>.full.json beside the definition it read.
  // The union filesystem takes a write wherever the parent directory exists,
  // so def/ is created in the sandbox and the diagnostic file lands there
  // rather than in the repository.
  ufs.vol.mkdirSync(DEF_FOLDER, { recursive: true })

  return ufs
}



async function prepCaseGuide(c: Case, fs: FST) {
  const guideFileName = fullname(c) + '-guide.aontu'
  const realGuideFilePath = Path.join(TOP_FOLDER, 'guide', guideFileName)
  const virtualGuideFilePath = Path.join('/model', 'guide', guideFileName)

  let guideFileSrc = ''
  const realExists = Fs.existsSync(realGuideFilePath)

  if (realExists) {
    guideFileSrc = Fs.readFileSync(realGuideFilePath).toString('utf8')
  }
  else {
    guideFileSrc = `
@"@voxgig/apidef/model/guide.aontu"

@"${fullname(c)}-base-guide.aontu"

guide:{}
`
    Fs.writeFileSync(realGuideFilePath, guideFileSrc)
  }

  // Ensure guide file is in virtual fs — a /model path, so the injected fs.
  fs.writeFileSync(virtualGuideFilePath, guideFileSrc)


}


async function makeBuild(c: Case, fs: FST) {
  let folder = '/model'
  let outprefix = fullname(c) + '-'

  const buildSpec: any = {
    folder,
    debug: 'debug',
    outprefix,
    why: {
      show: true
    }
  }

  if (isGraphql(c)) {
    buildSpec.kind = 'GraphQL'
    buildSpec.endpoint = c.endpoint
  }

  buildSpec.fs = fs

  const build = await ApiDef.makeBuild(buildSpec)

  return build
}


async function runBuild(c: Case, build: any, step: any) {
  const model = {
    name: c.name,
    def: fullname(c) + '.' + c.format
  }

  const spec = {
    spec: {
      base: Path.normalize(Path.join(__dirname, '..')),
      buildargs: {
        apidef: {
          ctrl: {
            step
          }
        }
      }
    }
  }

  const bres = await build(model, spec, {})

  return bres
}



function validateGuide(c: Case, fails: any[], bres: any, fs: FST, vol: any, testmetrics: any) {
  const todoarg = process.env.TEST_TODO
  const showtodo = ('' + todoarg).match(/hide/i)

  const cfn = fullname(c)

  const volJSON = vol.toJSON()
  const baseGuide = readModelSource(volJSON, '/model/guide', `${cfn}-base-guide`)


  const generatedBaseGuideFile = Path.join(TOP_FOLDER, 'guide', `${cfn}-base-guide.gen.aontu`)
  Fs.writeFileSync(generatedBaseGuideFile, baseGuide)


  const expectedBaseGuideFile = Path.join(TOP_FOLDER, 'guide', `${cfn}-base-guide.aontu`)

  if (UPDATE_SNAPSHOTS || !Fs.existsSync(expectedBaseGuideFile)) {
    Fs.writeFileSync(expectedBaseGuideFile, baseGuide)
  }

  const expectedBaseGuide = Fs.readFileSync(expectedBaseGuideFile, 'utf8').trim()



  if (expectedBaseGuide !== baseGuide) {
    const difflines = Diff.diffLines(expectedBaseGuide, baseGuide)

    // Comments with ## are considered TODOs
    let todocount = 0
    const cleanExpected =
      expectedBaseGuide.replace(/[^\n#]*##[^\n]*\n/g, () => (todocount++, ''))
    testmetrics.todo += todocount
    if (cleanExpected !== baseGuide) {
      fails.push('MISMATCH:' + cfn + '\n' + prettyDiff(difflines))
    }
    else {
      console.log("OPEN TODOS: " + cfn + ' ' + todocount)
      if (!showtodo) {
        console.log('\n' + prettyDiff(difflines) + '\n')
      }
    }
  }


  const finalGuide = formatJSONIC(bres.guide).trim()

  // Keep the generated final-guide on disk next to the expected one, the same
  // way base-guide and the entity models do. Without it, final-guide is the
  // one fixture family that can only be refreshed by deleting the expected
  // file first.
  const generatedFinalGuideFile =
    Path.join(TOP_FOLDER, 'guide', `${cfn}-final-guide.gen.aontu`).trim()

  Fs.writeFileSync(generatedFinalGuideFile, finalGuide)


  const expectedFinalGuideFile =
    Path.join(TOP_FOLDER, 'guide', `${cfn}-final-guide.aontu`).trim()

  if (UPDATE_SNAPSHOTS || !Fs.existsSync(expectedFinalGuideFile)) {
    Fs.writeFileSync(expectedFinalGuideFile, finalGuide)
  }

  const expectedFinalGuide = Fs.readFileSync(expectedFinalGuideFile, 'utf8').trim()

  printMismatch(expectedFinalGuide, finalGuide, testmetrics, fails, cfn, showtodo)
}


function printMismatch(
  expected: string,
  found: string,
  testmetrics: any,
  fails: any[],
  cfn: string,
  showtodo: any
) {

  if (expected !== found) {
    const difflines = Diff.diffLines(expected, found)

    // Comments with ## are considered TODOs
    let todocount = 0
    const cleanExpected =
      expected.replace(/[^\n#]*##[^\n]*\n/g, () => (todocount++, ''))
    testmetrics.todo += todocount
    if (cleanExpected !== found) {
      fails.push('MISMATCH:' + cfn + '\n' + prettyDiff(difflines))
    }
    else {
      console.log("OPEN TODOS: " + cfn + ' ' + todocount)
      if (!showtodo) {
        console.log('\n' + prettyDiff(difflines) + '\n')
      }
    }
  }

}




function validateModel(c: Case, fails: any[], bres: any, fs: FST, vol: any, testmetrics: any) {
  const todoarg = process.env.TEST_TODO
  const showtodo = ('' + todoarg).match(/hide/i)

  const cfn = fullname(c)

  const volJSON = vol.toJSON()

  Fs.mkdirSync(__dirname + '/../model/' + `${cfn}`, { recursive: true })
  if (UPDATE_SNAPSHOTS) {
    const folder = Path.join(TOP_FOLDER, 'model', cfn)
    for (const file of Fs.readdirSync(folder)) {
      if (file.startsWith(cfn + '-') && file.endsWith('.aontu')) {
        Fs.unlinkSync(Path.join(folder, file))
      }
    }
  }


  each(bres.apimodel.main.kit.entity, (entity: any) => {
    const efn = `${cfn}-${entity.name}`

    const entitySrc = readModelSource(volJSON, '/model/entity', efn)

    const generatedSrcFile = __dirname + '/../model/' + `${cfn}/${efn}.gen.aontu`
    Fs.writeFileSync(generatedSrcFile, entitySrc)

    const expectedSrcFile = __dirname + '/../model/' + `${cfn}/${efn}.aontu`

    if (UPDATE_SNAPSHOTS || !Fs.existsSync(expectedSrcFile)) {
      Fs.writeFileSync(expectedSrcFile, entitySrc)
    }

    const expectedEntitySrc =
      Fs.readFileSync(expectedSrcFile, 'utf8')
        .trim()


    if (expectedEntitySrc !== entitySrc) {
      const difflines = Diff.diffLines(expectedEntitySrc, entitySrc)

      // Comments with ## are considered TODOs
      let todocount = 0
      const cleanExpected =
        expectedEntitySrc.replace(/[^\n#]*##[^\n]*\n/g, () => (todocount++, ''))
      testmetrics.todo += todocount
      if (cleanExpected !== entitySrc) {
        fails.push('MISMATCH:' + efn + '\n' + prettyDiff(difflines))
      }
      else {
        console.log("OPEN TODOS: " + cfn + ' ' + todocount)
        if (!showtodo) {
          console.log('\n' + prettyDiff(difflines) + '\n')
        }
      }
    }
  })
}



function prettyDiff(difflines: any[]) {
  const out: string[] = []

  if ('hide' === process.env.TEST_PRETTYDIFF) {
    return
  }


  let prev: any = undefined
  let last = 'same'
  difflines.forEach((part: any) => {
    if (part.added) {
      if ('same' === last && prev) {
        const prevlines = prev.value.split('\n')
        out.push('\n' + prevlines.slice(prevlines.length - 4, prevlines.length).join('\n'))
        prev = undefined
      }
      out.push('\x1b[38;5;220m<<<<<<< GENERATED\n')
      out.push(part.value)
      out.push('>>>>>>> GENERATED\n\x1b[0m')
      last = 'added'
    }
    else if (part.removed) {
      if (part.value.trim().startsWith('###')) {
        // ignore as comment
        last = 'same'
        prev = part
      }
      else if (part.value.trim().startsWith('##')) {
        out.push(`\x1b[93m####### TODO: ${part.value}\x1b[0m`)
        last = 'same'
        prev = part
      }
      else {
        if ('same' === last && prev) {
          const prevlines = prev.value.split('\n')
          out.push('\n' + prevlines.slice(prevlines.length - 4, prevlines.length).join('\n'))
          prev = undefined
        }
        out.push('\x1b[92m<<<<<<< EXISTING\n')
        out.push(part.value)
        out.push('>>>>>>> EXISTING\n\x1b[0m')
        last = 'removed'
      }
    }
    else {
      if ('same' !== last) {
        out.push(part.value.split('\n').slice(0, 4).join('\n') + '\n--- --- ---\n')
      }
      prev = part
      last = 'same'
    }
  })

  const content = out.join('')
  return content

}
