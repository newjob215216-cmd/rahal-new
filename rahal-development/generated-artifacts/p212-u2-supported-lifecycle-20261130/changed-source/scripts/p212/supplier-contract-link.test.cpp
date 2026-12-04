/* Compile/link inspection ONLY. Refusing implementations, NEVER production. */
#define R29_NATIVE_SUPPLIER_IMPLEMENTATION
#define R439_NATIVE_RESOURCE_IMPLEMENTATION
#define R439_TERMINAL_SUPPLIER_IMPLEMENTATION
#include "../../artifacts/rahal/lib/rawEvidence/persistence/trustedCoreSupplier.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/nativeResourceContract.node.h"
#include "../../artifacts/rahal/lib/rawEvidence/persistence/guardianTerminalContract.node.h"
#include <type_traits>
static_assert(std::is_same_v<decltype(&rahal29_governed_supplier),const R29Supplier *(*)(void)>);
static_assert(std::is_same_v<decltype(&rahal439_resource_binding),
 int (*)(const sqlite3_api_routines *,R439ResourceBinding *)>);
static_assert(std::is_same_v<decltype(&rahal439_terminal_supplier),const R439TerminalSupplier *(*)(void)>);
const R29Supplier *rahal29_governed_supplier(void){return nullptr;}
int rahal439_resource_binding(const sqlite3_api_routines *,R439ResourceBinding *){return -1;}
const R439TerminalSupplier *rahal439_terminal_supplier(void){return nullptr;}
