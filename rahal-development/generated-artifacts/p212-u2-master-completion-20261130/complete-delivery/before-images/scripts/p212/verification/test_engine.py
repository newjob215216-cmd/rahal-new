"""Tooling regressions: immutable raw evidence and reuse, not application tests."""
import json,shutil,sys,tempfile,unittest
from pathlib import Path
from .engine import ROOT,Evidence,sha,dependencies
class EvidenceTests(unittest.TestCase):
    def setUp(self):
        base=ROOT/"generated-artifacts/p212-verification-tooling";base.mkdir(parents=True,exist_ok=True)
        self.tmp=tempfile.TemporaryDirectory(dir=base);self.root=Path(self.tmp.name)
        self.source=self.root/"input.txt";self.source.write_text("initial")
        self.cache=self.root/"cache";self.n=0
    def tearDown(self):self.tmp.cleanup()
    def execute(self,command=None):
        self.n+=1;e=Evidence(self.root/str(self.n),shutil.which("node"),self.cache)
        result=e.run("fixture",command or [sys.executable,"-c","print('owned fixture')"],[self.source])
        return e,result
    def test_identical_inputs_reuse_actual_raw_logs(self):
        e,a=self.execute();f,b=self.execute()
        self.assertEqual(a["disposition"],"PASSED");self.assertEqual(b["disposition"],"REUSED_IDENTICAL_INPUTS")
        self.assertEqual((e.out/"001-fixture.stdout").read_bytes(),(f.out/"001-fixture.stdout").read_bytes())
    def test_changed_source_never_reuses(self):
        self.execute();self.source.write_text("changed");_,b=self.execute();self.assertEqual(b["disposition"],"PASSED")
    def test_changed_command_never_reuses(self):
        self.execute();_,b=self.execute([sys.executable,"-c","print('different')"])
        self.assertEqual(b["disposition"],"PASSED")
    def test_failure_preserves_raw_and_is_not_cached(self):
        e,a=self.execute([sys.executable,"-c","import sys;print('first failure');sys.exit(7)"])
        self.assertEqual(a["disposition"],"FAILED");self.assertEqual(a["exitCode"],7)
        self.assertIn(b"first failure",(e.out/"001-fixture.stdout").read_bytes())
        self.assertFalse((self.cache/a["fingerprint"]).exists())
    def test_empty_invalid_null_and_mismatched_cache_digests_refuse_reuse(self):
        for value in ("",None,False,8,"not-a-digest","0"*64):
            with self.subTest(digest=value):
                e,a=self.execute()
                path=self.cache/a["fingerprint"]/"receipt.json"
                old=json.loads(path.read_text());old["cacheFiles"]["stdout"]=value
                path.write_text(json.dumps(old));_,b=self.execute()
                self.assertEqual(b["disposition"],"PASSED")
                shutil.rmtree(self.cache)
    def test_modified_cache_payload_refuses_reuse(self):
        _,a=self.execute();(self.cache/a["fingerprint"]/"stdout").write_text("corrupt")
        _,b=self.execute();self.assertEqual(b["disposition"],"PASSED")
    def test_replaced_payload_and_cache_digest_cannot_override_original_raw_digest(self):
        _,a=self.execute();folder=self.cache/a["fingerprint"];path=folder/"receipt.json"
        (folder/"stdout").write_text("replacement")
        old=json.loads(path.read_text());old["cacheFiles"]["stdout"]=sha(folder/"stdout")
        path.write_text(json.dumps(old));_,b=self.execute();self.assertEqual(b["disposition"],"PASSED")
    def test_malformed_cache_receipt_is_preserved_and_never_reused(self):
        _,a=self.execute();path=self.cache/a["fingerprint"]/"receipt.json";path.write_text("not json")
        _,b=self.execute();self.assertEqual(b["disposition"],"PASSED");self.assertEqual(path.read_text(),"not json")
    def test_cache_path_traversal_is_rejected_before_read(self):
        _,a=self.execute();path=self.cache/a["fingerprint"]/"receipt.json"
        old=json.loads(path.read_text());old["cacheFiles"]["../../outside"]="0"*64;path.write_text(json.dumps(old))
        _,b=self.execute();self.assertEqual(b["disposition"],"PASSED")
    def test_context_not_matching_fingerprint_is_rejected(self):
        _,a=self.execute();path=self.cache/a["fingerprint"]/"receipt.json"
        old=json.loads(path.read_text());old["command"]=["forged"];path.write_text(json.dumps(old))
        _,b=self.execute();self.assertEqual(b["disposition"],"PASSED")
    def test_source_change_during_command_fails_evidence(self):
        _,b=self.execute([sys.executable,"-c","from pathlib import Path;import sys;Path(sys.argv[1]).write_text('changed')",str(self.source)])
        self.assertFalse(b["inputsUnchanged"]);self.assertEqual(b["disposition"],"FAILED")
    def test_output_and_cache_must_be_ignored_artifact_paths(self):
        with self.assertRaises(ValueError):Evidence("/tmp/not-an-evidence-root",shutil.which("node"))
        with self.assertRaises(ValueError):Evidence(self.root/"badcache",shutil.which("node"),"/tmp/outside")
    def test_no_database_or_auth_credentials_are_forwarded(self):
        e,_=self.execute()
        self.assertFalse({"DATABASE_URL","MIGRATION_DATABASE_URL","GH_TOKEN","GITHUB_TOKEN"}&set(e.env))
    def test_relative_dependency_cycle_is_finite_and_exact(self):
        a=self.root/"a.mjs";b=self.root/"b.mjs"
        a.write_text("import './b.mjs';");b.write_text("export * from './a.mjs';")
        self.assertEqual(dependencies([a]),{a,b})
    def test_unresolved_relative_input_is_not_silently_ignored(self):
        a=self.root/"a.mjs";a.write_text("import './absent.mjs';")
        with self.assertRaises(ValueError):dependencies([a])
    def test_c_include_spelling_inside_javascript_regex_is_not_an_import(self):
        a=self.root/"a.mjs";a.write_text('const pattern=/^#include "absent\\\\.node\\\\.c"/gm;')
        self.assertEqual(dependencies([a]),{a})
    def test_quoted_c_include_is_bound(self):
        a=self.root/"a.c";b=self.root/"b.h";a.write_text('#include "b.h"\\n');b.write_text("/* owned */")
        self.assertEqual(dependencies([a]),{a,b})
    def test_cpp_runtime_does_not_inherit_node_support_preload(self):
        e,b=self.execute([sys.executable,"-c","import os;assert 'LD_PRELOAD' not in os.environ"])
        self.assertEqual(b["disposition"],"PASSED")
    def test_existing_output_is_not_overwritten(self):
        e,_=self.execute()
        with self.assertRaises(FileExistsError):Evidence(e.out,shutil.which("node"))
if __name__=="__main__":unittest.main()
