#include <stdio.h>
#include <sqlite3ext.h>
SQLITE_EXTENSION_INIT1
#include "../../artifacts/rahal/lib/rawEvidence/persistence/catalogLimitsA38.node.h"
int main(void){
  (void)&catalog_limits38_check;
  printf("{\"profileEntries\":%zu,\"staticProfileBytes\":%zu,\"instanceLimitProved\":false,\"wholeEngineR3\":false}\n",
    sizeof(catalog_limits38)/sizeof(catalog_limits38[0]),sizeof(catalog_limits38));
  return 0;
}
