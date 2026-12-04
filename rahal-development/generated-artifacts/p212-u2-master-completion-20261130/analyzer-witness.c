#include <stdlib.h>
void deliberately_leaked_allocation(void) {
    void *allocation = malloc(16);
    (void)allocation;
}
